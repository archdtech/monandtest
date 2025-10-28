import { Server as NetServer } from 'http';
import { NextApiRequest, NextApiResponse } from 'next';
import { Server as ServerIO } from 'socket.io';

export const config = {
  api: {
    bodyParser: false,
  },
};

const SocketHandler = (req: NextApiRequest, res: NextApiResponse & { socket: any }) => {
  if (res.socket.server.io) {
    console.log('Socket is already running');
  } else {
    console.log('Socket is initializing');
    const httpServer: NetServer = res.socket.server as any;
    const io = new ServerIO(httpServer, {
      path: '/api/socket/io',
      addTrailingSlash: false,
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });

    // Authentication middleware
    io.use(async (socket, next) => {
      try {
        // TODO: Implement proper authentication with Clerk
        // const token = socket.handshake.auth.token;
        // const user = await verifyToken(token);
        // socket.userId = user.id;
        // socket.userRole = user.role;
        socket.userId = 'demo-user'; // Demo mode
        socket.userRole = 'analyst'; // Demo mode
        next();
      } catch (error) {
        next(new Error('Authentication error'));
      }
    });

    io.on('connection', (socket) => {
      console.log(`User connected: ${socket.userId}`);

      // Join user to their personal room
      socket.join(`user:${socket.userId}`);

      // Join role-based rooms
      socket.join(`role:${socket.userRole}`);

      // Handle room subscriptions
      socket.on('subscribe', (data) => {
        const { room } = data;
        
        // Validate room subscription
        if (isValidRoom(room, socket.userRole)) {
          socket.join(room);
          socket.emit('subscribed', { room });
          console.log(`User ${socket.userId} subscribed to room: ${room}`);
        } else {
          socket.emit('error', { message: 'Invalid room or insufficient permissions' });
        }
      });

      socket.on('unsubscribe', (data) => {
        const { room } = data;
        socket.leave(room);
        socket.emit('unsubscribed', { room });
        console.log(`User ${socket.userId} unsubscribed from room: ${room}`);
      });

      // Handle document processing updates
      socket.on('document_processing_status', (data) => {
        const { documentId, status } = data;
        
        // Broadcast to users subscribed to this document
        socket.to(`document:${documentId}`).emit('document_update', {
          documentId,
          status,
          timestamp: new Date().toISOString(),
        });
      });

      // Handle exception updates
      socket.on('exception_update', (data) => {
        const { exceptionId, status, assignedTo } = data;
        
        // Broadcast to relevant rooms
        socket.to(`exception:${exceptionId}`).emit('exception_updated', {
          exceptionId,
          status,
          assignedTo,
          timestamp: new Date().toISOString(),
        });

        // Notify assigned user
        if (assignedTo) {
          socket.to(`user:${assignedTo}`).emit('exception_assigned', {
            exceptionId,
            timestamp: new Date().toISOString(),
          });
        }
      });

      // Handle vendor updates
      socket.on('vendor_update', (data) => {
        const { vendorId, update } = data;
        
        socket.to(`vendor:${vendorId}`).emit('vendor_updated', {
          vendorId,
          update,
          timestamp: new Date().toISOString(),
        });
      });

      // Handle system notifications
      socket.on('system_notification', (data) => {
        const { type, message, severity, target } = data;
        
        const notification = {
          id: generateNotificationId(),
          type,
          message,
          severity: severity || 'info',
          timestamp: new Date().toISOString(),
        };

        if (target) {
          // Send to specific target
          socket.to(target).emit('notification', notification);
        } else {
          // Broadcast to all connected users
          io.emit('notification', notification);
        }
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.userId}`);
      });
    });

    res.socket.server.io = io;
  }
  res.end();
};

function isValidRoom(room: string, userRole: string): boolean {
  // Define room access rules based on user role
  const rolePermissions = {
    admin: ['*'], // Admin can access all rooms
    analyst: ['vendor:*', 'document:*', 'exception:*', 'reports:*'],
    viewer: ['vendor:*', 'reports:*'],
    vendor: ['vendor:*', 'document:*'],
  };

  const permissions = rolePermissions[userRole as keyof typeof rolePermissions] || [];
  
  if (permissions.includes('*')) {
    return true;
  }

  return permissions.some(permission => {
    if (permission.endsWith('*')) {
      return room.startsWith(permission.slice(0, -1));
    }
    return room === permission;
  });
}

function generateNotificationId(): string {
  return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export default SocketHandler;