// Cầu nối trang muasamcong <-> nền extension Tra giá. Chỉ chạy việc khi nền xác nhận đây là tab quét.
chrome.runtime.sendMessage({ t: 'job?' }, job => {
  if (chrome.runtime.lastError || !job) return;
  window.addEventListener('message', e => { if (e.source === window && e.data && e.data.__tgOut === 1) chrome.runtime.sendMessage(e.data); });
  const go = () => window.postMessage({ __tgIn: 1, job }, '*');
  document.readyState === 'complete' ? setTimeout(go, 1500) : window.addEventListener('load', () => setTimeout(go, 1500));
});
