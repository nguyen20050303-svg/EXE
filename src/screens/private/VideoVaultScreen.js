import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert 
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { getVaultFiles, uploadFileToVault } from '../../services/api';
import { formatDate } from '../../utils/helpers';

export default function VideoVaultScreen() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadVideos();
  }, []);

  const loadVideos = async () => {
    setLoading(true);
    const data = await getVaultFiles('video');
    setVideos(data);
    setLoading(false);
  };

  const handleImportVideo = async () => {
    // 1. Xin quyền truy cập thư viện
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Quyền truy cập', 'Ứng dụng cần quyền truy cập thư viện để ẩn video!');
      return;
    }

    // 2. Mở trình chọn video
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: false,
    });

    if (result.canceled) return;

    // 3. Tải lên và mã hóa tệp tin video
    const asset = result.assets[0];
    setUploading(true);

    const uriParts = asset.uri.split('/');
    const fileName = asset.fileName || uriParts[uriParts.length - 1];
    const mimeType = asset.mimeType || 'video/mp4';

    const uploadRes = await uploadFileToVault(asset.uri, fileName, mimeType);
    setUploading(false);

    if (uploadRes.error) {
      Alert.alert('Lỗi', 'Không thể mã hóa và tải video lên server.');
    } else {
      Alert.alert('Thành công', 'Đã mã hóa và di chuyển video vào kho ẩn!');
      loadVideos(); // Refresh list
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Kho video bảo mật</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#0A84FF" style={{ marginTop: 100 }} />
      ) : (
        <FlatList
          data={videos}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.videoItem}
              onPress={() => Alert.alert('Thông tin tệp tin', `Tên: ${item.file_name}\nDung lượng: ${formatSize(item.file_size)}\nURL Stream: ${item.url}`)}
            >
              {/* Thumbnail giả lập chứa icon Video */}
              <View style={styles.thumbnailPlaceholder}>
                <Text style={styles.playIcon}>▶</Text>
              </View>
              <View style={styles.videoInfo}>
                <Text style={styles.videoTitle} numberOfLines={1}>{item.file_name}</Text>
                <Text style={styles.videoMeta}>{formatSize(item.file_size)} • {formatDate(item.created_at)}</Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Chưa có video nào được bảo mật.</Text>
            </View>
          }
        />
      )}

      {/* Nút nhập tệp tin */}
      <TouchableOpacity 
        style={styles.importButton} 
        onPress={handleImportVideo}
        disabled={uploading}
      >
        {uploading ? (
          <ActivityIndicator size="small" color="#FFF" />
        ) : (
          <Text style={styles.importButtonText}>Nhập video từ thư viện</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    padding: 15,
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
  videoItem: {
    flexDirection: 'row',
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    alignItems: 'center',
  },
  thumbnailPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 6,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIcon: {
    color: '#0A84FF',
    fontSize: 22,
    fontWeight: 'bold',
  },
  videoInfo: {
    flex: 1,
    marginLeft: 15,
  },
  videoTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  videoMeta: {
    color: '#8E8E93',
    fontSize: 12,
    marginTop: 4,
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
    backgroundColor: '#0A84FF',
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
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
