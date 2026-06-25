// Cấu hình kết nối API Backend
// LƯU Ý: Nếu test trên điện thoại thật bằng Expo Go, hãy đổi 'localhost' thành địa chỉ IP nội bộ của máy tính bạn (ví dụ: '192.168.1.50')
export const API_BASE_URL = 'http://localhost:8080';

// API Xác thực mã PIN & Tìm kiếm ngụy trang
export const checkPinStatus = async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/status`);
    return await res.json();
  } catch (error) {
    console.error('Lỗi checkPinStatus:', error);
    return { hasPin: false };
  }
};

export const setupPin = async (pin) => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
    return await res.json();
  } catch (error) {
    console.error('Lỗi setupPin:', error);
    return { error: 'Không thể kết nối đến Server' };
  }
};

export const verifyPin = async (pin) => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
    return await res.json();
  } catch (error) {
    console.error('Lỗi verifyPin:', error);
    return { success: false, error: 'Không thể kết nối đến Server' };
  }
};

// Gọi API tìm kiếm ngụy trang (đưa mã PIN ẩn hoặc từ khóa tìm kiếm)
export const apiSearch = async (query) => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    return await res.json();
  } catch (error) {
    console.error('Lỗi apiSearch:', error);
    return { space: 'PUBLIC', notes: [] };
  }
};

// API Ghi chú (Notes)
export const getPublicNotes = async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/notes/public`);
    return await res.json();
  } catch (error) {
    console.error('Lỗi getPublicNotes:', error);
    return [];
  }
};

export const createPublicNote = async (title, content) => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/notes/public`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, content }),
    });
    return await res.json();
  } catch (error) {
    console.error('Lỗi createPublicNote:', error);
    return { error: 'Lỗi kết nối' };
  }
};

export const getSecretNotes = async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/notes/secret`);
    return await res.json();
  } catch (error) {
    console.error('Lỗi getSecretNotes:', error);
    return [];
  }
};

export const createSecretNote = async (title, content) => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/notes/secret`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, content }),
    });
    return await res.json();
  } catch (error) {
    console.error('Lỗi createSecretNote:', error);
    return { error: 'Lỗi kết nối' };
  }
};

// API Kho lưu trữ (Vault Media)
export const getVaultFiles = async (type) => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/vault/files?type=${type}`);
    return await res.json();
  } catch (error) {
    console.error('Lỗi getVaultFiles:', error);
    return [];
  }
};

// Tải lên tệp tin mã hóa
export const uploadFileToVault = async (fileUri, fileName, fileType) => {
  try {
    const formData = new FormData();
    formData.append('file', {
      uri: fileUri,
      name: fileName || 'file',
      type: fileType || 'image/jpeg',
    });

    const res = await fetch(`${API_BASE_URL}/api/vault/upload`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'multipart/form-data',
      },
      body: formData,
    });
    return await res.json();
  } catch (error) {
    console.error('Lỗi uploadFileToVault:', error);
    return { error: 'Lỗi tải lên file' };
  }
};
