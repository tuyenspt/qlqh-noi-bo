// Cấu hình ứng dụng. Chỉ cần sửa API_URL sau khi triển khai Apps Script (xem HUONG-DAN-TRIEN-KHAI.md).
// Dùng "self" để cả trang và service worker (nhận thông báo) cùng đọc được.
self.APP_CONFIG = {
  // Dán URL "Web app" của Apps Script, dạng https://script.google.com/macros/s/.../exec
  API_URL: 'https://script.google.com/macros/s/AKfycbyH2TZXxDmWX5dEnNyXEdednEZYec2nstGTMVdPyhVuBEjDaX0pMXw3enpAzVstGZnjaw/exec',
  // Tự làm mới dữ liệu khi mở lại ứng dụng nếu dữ liệu cũ hơn số phút này
  AUTO_REFRESH_MINUTES: 1,
  // Khi đang mở ứng dụng: cứ sau số phút này tự tải lại văn bản
  POLL_MINUTES: 3
};
