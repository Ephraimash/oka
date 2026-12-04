import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { io as createClient } from 'socket.io-client';
import { httpServer, io } from '../server.js';

let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    httpServer.listen(0, '127.0.0.1', resolve);
  });
  const address = httpServer.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    io.close((error) => (error ? reject(error) : resolve()));
  });
});

const connectClient = () =>
  new Promise((resolve, reject) => {
    const socket = createClient(baseUrl, {
      forceNew: true,
      reconnection: false,
    });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });

const waitForEvent = (socket, eventName) =>
  new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Timed out waiting for ${eventName}`)), 2000);
    socket.once(eventName, (payload) => {
      clearTimeout(timeout);
      resolve(payload);
    });
  });

test('health endpoint allows all origins', async () => {
  const response = await fetch(`${baseUrl}/health`, {
    headers: { Origin: 'https://example.test' },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), '*');
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('room membership and WebRTC offers are relayed only within the room', async (context) => {
  const host = await connectClient();
  const guest = await connectClient();
  const outsider = await connectClient();
  context.after(() => {
    host.disconnect();
    guest.disconnect();
    outsider.disconnect();
  });

  host.emit('join-room', { roomId: 'abc-defg-hij', displayName: 'Host' });
  assert.deepEqual(await waitForEvent(host, 'room-users'), []);

  const joinNotice = waitForEvent(host, 'user-joined');
  guest.emit('join-room', { roomId: 'abc-defg-hij', displayName: 'Guest' });
  assert.deepEqual(await waitForEvent(guest, 'room-users'), [
    { socketId: host.id, displayName: 'Host' },
  ]);
  assert.deepEqual(await joinNotice, {
    socketId: guest.id,
    displayName: 'Guest',
  });

  const offer = {
    type: 'offer',
    sdp: 'test-sdp',
  };
  const receivedOffer = waitForEvent(guest, 'offer');
  host.emit('offer', { target: guest.id, description: offer });
  assert.deepEqual(await receivedOffer, {
    sender: host.id,
    description: offer,
  });

  const answer = {
    type: 'answer',
    sdp: 'test-answer-sdp',
  };
  const receivedAnswer = waitForEvent(host, 'answer');
  guest.emit('answer', { target: host.id, description: answer });
  assert.deepEqual(await receivedAnswer, {
    sender: guest.id,
    description: answer,
  });

  const candidate = { candidate: 'candidate:test' };
  const receivedCandidate = waitForEvent(guest, 'ice-candidate');
  host.emit('ice-candidate', { target: guest.id, candidate });
  assert.deepEqual(await receivedCandidate, {
    sender: host.id,
    candidate,
  });

  const signalError = waitForEvent(outsider, 'signal-error');
  outsider.emit('offer', { target: guest.id, description: offer });
  assert.equal((await signalError).message, 'The other participant is no longer in this meeting.');
});

test('invalid room joins return a signaling error', async (context) => {
  const client = await connectClient();
  context.after(() => client.disconnect());

  const signalError = waitForEvent(client, 'signal-error');
  client.emit('join-room', { roomId: ' ' });
  assert.equal((await signalError).message, 'A meeting code is required.');
});
