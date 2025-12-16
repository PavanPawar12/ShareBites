// Store connected clients for SSE
const clients = new Set();

// Function to add a client to the SSE connection
export const addClient = (res) => {
  clients.add(res);
};

// Function to remove a client from the SSE connection
export const removeClient = (res) => {
  clients.delete(res);
};

// Function to broadcast updates to all connected clients
export const broadcastUpdate = (type, data) => {
  const message = JSON.stringify({ type, data, timestamp: new Date().toISOString() });
  clients.forEach(client => {
    try {
      client.write(`data: ${message}\n\n`);
    } catch (error) {
      // Remove client if write fails
      clients.delete(client);
    }
  });
};
