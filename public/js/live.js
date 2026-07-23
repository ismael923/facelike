let liveStream = null;
let activeLive = null;
let isLiveHost = false;
const peerConnections = new Map();
const rtcConfig = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initShell();
  if (!user) return;
  const video = document.getElementById('live-video');
  const remoteVideo = document.getElementById('remote-video');
  const placeholder = document.getElementById('live-placeholder');
  const cameraBtn = document.getElementById('camera-btn');
  const cameraToggleBtn = document.getElementById('camera-toggle-btn');
  const microToggleBtn = document.getElementById('micro-toggle-btn');
  const startBtn = document.getElementById('start-live-btn');
  const deviceStatus = document.getElementById('device-status');
  const titleInput = document.getElementById('live-title');
  const titleDisplay = document.getElementById('live-title-display');
  const status = document.getElementById('live-status');
  const viewerCount = document.getElementById('viewer-count');

  titleInput.addEventListener('input', () => { titleDisplay.textContent = titleInput.value.trim() || 'Ma session Live'; });
  cameraBtn.addEventListener('click', async () => {
    if (!navigator.mediaDevices?.getUserMedia) return showToast('La caméra et le micro nécessitent HTTPS ou localhost.', 'error');
    cameraBtn.disabled = true;
    try {
      liveStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      video.srcObject = liveStream;
      placeholder.hidden = true;
      cameraBtn.textContent = 'Caméra et micro autorisés';
      cameraToggleBtn.disabled = false;
      microToggleBtn.disabled = false;
      startBtn.disabled = false;
      deviceStatus.textContent = 'Caméra et micro actifs';
      showToast('Caméra et micro autorisés.', 'success');
    } catch (error) {
      cameraBtn.disabled = false;
      deviceStatus.textContent = 'Autorisation refusée';
      showToast(error.name === 'NotAllowedError' ? 'Autorisez la caméra et le micro dans les réglages du navigateur.' : 'Impossible d’accéder à la caméra et au micro.', 'error');
    }
  });
  cameraToggleBtn.addEventListener('click', () => toggleTrack('video', cameraToggleBtn, 'Caméra'));
  microToggleBtn.addEventListener('click', () => toggleTrack('audio', microToggleBtn, 'Micro'));

  startBtn.addEventListener('click', () => {
    if (!socket || !liveStream) return;
    if (isLiveHost) { socket.emit('live_stop'); stopLocalLive(); return; }
    isLiveHost = true;
    activeLive = { hostId: user.id, title: titleInput.value.trim() || 'Ma session Live' };
    socket.emit('live_start', { title: activeLive.title });
    setLiveState(activeLive.title, 0);
    startBtn.textContent = 'Arrêter le live';
    showToast('Live lancé.', 'success');
  });

  document.getElementById('live-chat-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = document.getElementById('live-chat-input');
    const content = input.value.trim();
    if (!content || !activeLive || !socket) return;
    socket.emit('live_chat', { hostId: activeLive.hostId, content });
    input.value = '';
  });

  socket.on('live_started', (live) => {
    activeLive = live;
    isLiveHost = Number(live.hostId) === Number(user.id);
    setLiveState(live.title, live.viewerCount);
    if (!isLiveHost) { video.hidden = true; remoteVideo.hidden = false; socket.emit('live_watch', { hostId: live.hostId }); }
  });
  socket.on('live_viewer_joined', async ({ viewerSocketId }) => {
    if (!isLiveHost || !liveStream) return;
    const peer = createPeer(viewerSocketId, true);
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    socket.emit('live_offer', { viewerSocketId, offer });
  });
  socket.on('live_offer', async ({ hostSocketId, offer }) => {
    const peer = createPeer(hostSocketId, false);
    await peer.setRemoteDescription(offer);
    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);
    socket.emit('live_answer', { hostSocketId, answer });
  });
  socket.on('live_answer', async ({ viewerSocketId, answer }) => { await peerConnections.get(viewerSocketId)?.setRemoteDescription(answer); });
  socket.on('live_ice_candidate', async ({ senderSocketId, candidate }) => { if (candidate) await peerConnections.get(senderSocketId)?.addIceCandidate(candidate); });
  socket.on('live_viewer_count', ({ hostId, viewerCount: count }) => {
    if (activeLive && Number(activeLive.hostId) === Number(hostId)) viewerCount.textContent = `● ${count} spectateur${count === 1 ? '' : 's'}`;
  });
  socket.on('live_chat', ({ fullname, content }) => appendChatMessage(fullname, content));
  socket.on('live_stopped', () => { stopLocalLive(); showToast('Le live est terminé.'); });
  socket.emit('live_join');

  window.addEventListener('beforeunload', () => { if (isLiveHost) socket.emit('live_stop'); stopLocalLive(); });

  function toggleTrack(kind, button, label) {
    const track = kind === 'video' ? liveStream?.getVideoTracks()[0] : liveStream?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    button.textContent = `${label} ${track.enabled ? 'actif' : 'désactivé'}`;
    deviceStatus.textContent = `Caméra ${liveStream.getVideoTracks()[0]?.enabled ? 'active' : 'désactivée'} et micro ${liveStream.getAudioTracks()[0]?.enabled ? 'actif' : 'désactivé'}`;
  }

  function createPeer(targetSocketId, host) {
    if (peerConnections.has(targetSocketId)) return peerConnections.get(targetSocketId);
    const peer = new RTCPeerConnection(rtcConfig);
    peerConnections.set(targetSocketId, peer);
    if (host) liveStream.getTracks().forEach((track) => peer.addTrack(track, liveStream));
    peer.onicecandidate = ({ candidate }) => { if (candidate) socket.emit('live_ice_candidate', { targetSocketId, candidate }); };
    peer.ontrack = ({ streams }) => { remoteVideo.srcObject = streams[0]; remoteVideo.hidden = false; placeholder.hidden = true; };
    peer.onconnectionstatechange = () => {
      if (['failed', 'closed', 'disconnected'].includes(peer.connectionState)) { peer.close(); peerConnections.delete(targetSocketId); }
    };
    return peer;
  }

  function setLiveState(title, count) {
    titleDisplay.textContent = title;
    status.textContent = 'En direct';
    status.classList.add('is-live');
    viewerCount.textContent = `● ${count} spectateur${count === 1 ? '' : 's'}`;
  }

  function stopLocalLive() {
    peerConnections.forEach((peer) => peer.close());
    peerConnections.clear();
    liveStream?.getTracks().forEach((track) => track.stop());
    liveStream = null;
    activeLive = null;
    isLiveHost = false;
    video.srcObject = null;
    remoteVideo.srcObject = null;
    video.hidden = false;
    remoteVideo.hidden = true;
    placeholder.hidden = false;
    placeholder.textContent = 'Aucun live en cours';
    status.textContent = 'Hors ligne';
    status.classList.remove('is-live');
    startBtn.textContent = 'Lancer le live';
    startBtn.disabled = true;
  }
});

function appendChatMessage(fullname, content) {
  const row = document.createElement('p');
  row.innerHTML = `<strong>${escapeHtml(fullname)}</strong> ${escapeHtml(content)}`;
  const list = document.getElementById('live-chat-list');
  list.appendChild(row);
  list.scrollTop = list.scrollHeight;
}
