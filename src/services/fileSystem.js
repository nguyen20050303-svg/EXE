// Service xử lý di chuyển và ẩn file vào thư mục riêng tư của ứng dụng
import * as FileSystem from 'expo-file-system';

export const hideFile = async (sourceUri, fileName) => {
  try {
    const destUri = `${FileSystem.documentDirectory}secure_vault/${fileName}`;
    
    // Đảm bảo thư mục secure_vault tồn tại
    const dirInfo = await FileSystem.getInfoAsync(`${FileSystem.documentDirectory}secure_vault/`);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(`${FileSystem.documentDirectory}secure_vault/`, { intermediates: true });
    }

    // Di chuyển tệp tin
    await FileSystem.moveAsync({
      from: sourceUri,
      to: destUri,
    });
    
    return destUri;
  } catch (error) {
    console.error('Lỗi khi ẩn file:', error);
    throw error;
  }
};
