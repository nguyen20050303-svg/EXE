import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  FlatList, 
  Image, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert,
  Dimensions
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { getVaultFiles, uploadFileToVault } from '../../services/api';

const WINDOW_WIDTH = Dimensions.get('window').width;
const COLUMN_SIZE = WINDOW_WIDTH / 3 - 10;

export default function PhotoVaultScreen() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadPhotos();
  }, []);

  const loadPhotos = async () => {
    setLoading(true);
    const data = await getVaultFiles('image');
    setPhotos(data);
    setLoading(false);
  };

  const handleImportPhoto = async () => {
    // 1. Xin quyền truy cập thư viện ảnh
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Quyền truy cập', 'Ứng dụng cần quyền truy cập thư viện để ẩn ảnh!');
      return;
    }

    // 2. Mở trình chọn ảnh
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 1,
    });

    if (result.canceled) return;

    // 3. Tải lên và mã hóa tệp tin
    const asset = result.assets[0];
    setUploading(true);

    // Lấy tên file từ URI
    const uriParts = asset.uri.split('/');
    const fileName = asset.fileName || uriParts[uriParts.length - 1];
    const mimeType = asset.mimeType || 'image/jpeg';

    const uploadRes = await uploadFileToVault(asset.uri, fileName, mimeType);
    setUploading(false);

    if (uploadRes.error) {
      Alert.alert('Lỗi', 'Không thể mã hóa và tải ảnh lên server.');
    } else {
      Alert.alert('Thành công', 'Đã di chuyển ảnh vào kho bảo mật thành công!');
      loadPhotos(); // Refresh list
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Kho ảnh riêng tư</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#FFD60A" style={{ marginTop: 100 }} />
      ) : (
        <FlatList
          data={photos}
          keyExtractor={(item) => item.id.toString()}
          numColumns={3}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
            <View style={styles.imageWrapper}>
              <Image 
                source={{ uri: item.url }} 
                style={styles.image} 
                resizeMode="cover"
              />
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Chưa có ảnh nào được bảo mật.</Text>
            </View>
          }
        />
      )}

      {/* Nút nhập tệp tin */}
      <TouchableOpacity 
        style={styles.importButton} 
        onPress={handleImportPhoto}
        disabled={uploading}
      >
        {uploading ? (
          <ActivityIndicator size="small" color="#000" />
        ) : (
          <Text style={styles.importButtonText}>Nhập ảnh từ thư viện</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    padding: 10,
    paddingTop: 60,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 20,
  },
  listContainer: {
    paddingBottom: 80,
  },
  imageWrapper: {
    margin: 5,
    width: COLUMN_SIZE,
    height: COLUMN_SIZE,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#222',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 100,
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
  },
  importButton: {
    backgroundColor: '#FFD60A', // Màu vàng đặc trưng của vùng bảo mật
    paddingVertical: 14,
    borderRadius: 10,
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  importButtonText: {
    color: '#121212',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
