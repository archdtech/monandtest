'use client';

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function TestWebSocket() {
  const [socket, setSocket] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [message, setMessage] = useState('');
  const [response, setResponse] = useState('');

  useEffect(() => {
    const socketInstance = io('http://localhost:3000', {
      path: '/api/socketio',
      transports: ['websocket', 'polling'],
    });

    socketInstance.on('connect', () => {
      setIsConnected(true);
      console.log('Connected to WebSocket server');
    });

    socketInstance.on('disconnect', () => {
      setIsConnected(false);
      console.log('Disconnected from WebSocket server');
    });

    socketInstance.on('message', (msg: any) => {
      setResponse(JSON.stringify(msg, null, 2));
      console.log('Received message:', msg);
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  const sendMessage = () => {
    if (socket && message.trim()) {
      socket.emit('message', {
        text: message.trim(),
        senderId: 'test-user',
        timestamp: new Date().toISOString()
      });
      setMessage('');
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            WebSocket Connection Test
            <span className={`text-sm px-2 py-1 rounded ${isConnected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Test Message:</label>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enter test message"
              className="w-full px-3 py-2 border rounded-md"
            />
            <Button onClick={sendMessage} disabled={!isConnected}>
              Send Message
            </Button>
          </div>
          
          {response && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Server Response:</label>
              <pre className="bg-gray-100 p-3 rounded-md text-sm overflow-auto">
                {response}
              </pre>
            </div>
          )}
          
          <div className="text-sm text-gray-600">
            <p>WebSocket URL: ws://localhost:3000/api/socketio</p>
            <p>Connection Status: {isConnected ? 'Connected' : 'Disconnected'}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}