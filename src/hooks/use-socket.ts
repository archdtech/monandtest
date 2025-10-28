'use client';

import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface UseSocketOptions {
  autoConnect?: boolean;
  reconnection?: boolean;
  reconnectionAttempts?: number;
  reconnectionDelay?: number;
}

interface Notification {
  id: string;
  type: string;
  message: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  timestamp: string;
}

interface DocumentUpdate {
  documentId: string;
  status: string;
  timestamp: string;
}

interface ExceptionUpdate {
  exceptionId: string;
  status: string;
  assignedTo?: string;
  timestamp: string;
}

interface VendorUpdate {
  vendorId: string;
  update: any;
  timestamp: string;
}

export function useSocket(options: UseSocketOptions = {}) {
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [documentUpdates, setDocumentUpdates] = useState<DocumentUpdate[]>([]);
  const [exceptionUpdates, setExceptionUpdates] = useState<ExceptionUpdate[]>([]);
  const [vendorUpdates, setVendorUpdates] = useState<VendorUpdate[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const socketRef = useRef<Socket | null>(null);

  const {
    autoConnect = true,
    reconnection = true,
    reconnectionAttempts = 5,
    reconnectionDelay = 1000,
  } = options;

  useEffect(() => {
    // Initialize socket connection
    const socket = io({
      path: '/api/socket/io',
      addTrailingSlash: false,
      autoConnect,
      reconnection,
      reconnectionAttempts,
      reconnectionDelay,
    });

    socketRef.current = socket;

    // Connection events
    socket.on('connect', () => {
      console.log('Connected to socket server');
      setIsConnected(true);
      setError(null);
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from socket server');
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setError(error.message);
      setIsConnected(false);
    });

    // Notification events
    socket.on('notification', (notification: Notification) => {
      setNotifications(prev => [notification, ...prev.slice(0, 49)]); // Keep last 50
    });

    // Document update events
    socket.on('document_update', (update: DocumentUpdate) => {
      setDocumentUpdates(prev => [update, ...prev.slice(0, 99)]); // Keep last 100
    });

    // Exception update events
    socket.on('exception_updated', (update: ExceptionUpdate) => {
      setExceptionUpdates(prev => [update, ...prev.slice(0, 99)]); // Keep last 100
    });

    socket.on('exception_assigned', (update: ExceptionUpdate) => {
      setExceptionUpdates(prev => [update, ...prev.slice(0, 99)]); // Keep last 100
    });

    // Vendor update events
    socket.on('vendor_updated', (update: VendorUpdate) => {
      setVendorUpdates(prev => [update, ...prev.slice(0, 99)]); // Keep last 100
    });

    // Subscription confirmation events
    socket.on('subscribed', ({ room }: { room: string }) => {
      console.log(`Subscribed to room: ${room}`);
    });

    socket.on('unsubscribed', ({ room }: { room: string }) => {
      console.log(`Unsubscribed from room: ${room}`);
    });

    // Error events
    socket.on('error', ({ message }: { message: string }) => {
      setError(message);
    });

    // Cleanup on unmount
    return () => {
      socket.disconnect();
    };
  }, [autoConnect, reconnection, reconnectionAttempts, reconnectionDelay]);

  // Socket actions
  const subscribe = (room: string) => {
    if (socketRef.current) {
      socketRef.current.emit('subscribe', { room });
    }
  };

  const unsubscribe = (room: string) => {
    if (socketRef.current) {
      socketRef.current.emit('unsubscribe', { room });
    }
  };

  const sendDocumentProcessingStatus = (documentId: string, status: string) => {
    if (socketRef.current) {
      socketRef.current.emit('document_processing_status', { documentId, status });
    }
  };

  const sendExceptionUpdate = (exceptionId: string, status: string, assignedTo?: string) => {
    if (socketRef.current) {
      socketRef.current.emit('exception_update', { exceptionId, status, assignedTo });
    }
  };

  const sendVendorUpdate = (vendorId: string, update: any) => {
    if (socketRef.current) {
      socketRef.current.emit('vendor_update', { vendorId, update });
    }
  };

  const sendSystemNotification = (
    type: string,
    message: string,
    severity: 'info' | 'warning' | 'error' | 'success' = 'info',
    target?: string
  ) => {
    if (socketRef.current) {
      socketRef.current.emit('system_notification', { type, message, severity, target });
    }
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const clearError = () => {
    setError(null);
  };

  return {
    isConnected,
    notifications,
    documentUpdates,
    exceptionUpdates,
    vendorUpdates,
    error,
    subscribe,
    unsubscribe,
    sendDocumentProcessingStatus,
    sendExceptionUpdate,
    sendVendorUpdate,
    sendSystemNotification,
    clearNotifications,
    clearError,
  };
}