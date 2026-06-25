import React, { useState, useContext, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { AuthProvider, AuthContext } from './src/context/AuthContext';
import NoteListScreen from './src/screens/public/NoteListScreen';
import NoteDetailScreen from './src/screens/public/NoteDetailScreen';
import VaultDashboardScreen from './src/screens/private/VaultDashboardScreen';
import PhotoVaultScreen from './src/screens/private/PhotoVaultScreen';
import VideoVaultScreen from './src/screens/private/VideoVaultScreen';
import PasscodeModal from './src/components/PasscodeModal';
import { apiSearch } from './src/services/api';

function MainAppContent() {
  const { isUnlocked, verifyPasscode, lock } = useContext(AuthContext);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchedNotes, setSearchedNotes] = useState(null);
  const [currentScreen, setCurrentScreen] = useState('NoteList'); 
  const [selectedNote, setSelectedNote] = useState(null);
  const [passcodeModalVisible, setPasscodeModalVisible] = useState(false);

  // Khi mở khóa thành công, tự động chuyển sang Dashboard của Kho bảo mật
  useEffect(() => {
    if (isUnlocked) {
      setCurrentScreen('VaultDashboard');
      setSearchQuery('');
      setSearchedNotes(null);
    }
  }, [isUnlocked]);

  // Xử lý tìm kiếm ngụy trang kết hợp bắt trigger mở khóa
  const handleSearchChange = async (text) => {
    setSearchQuery(text);
    if (!text.trim()) {
      setSearchedNotes(null);
      return;
    }

    const res = await apiSearch(text);
    if (res.space === 'PRIVATE') {
      // Nếu là chuỗi mật mã chính xác, kích hoạt xác thực và mở khóa
      await verifyPasscode(text);
    } else {
      // Nếu là tìm kiếm bình thường, cập nhật danh sách ghi chú ngụy trang
      setSearchedNotes(res.notes);
    }
  };

  // Điều hướng giả lập đơn giản phục vụ chạy thử ban đầu
  const navigateTo = (screenName, params = null) => {
    if (params && params.note) {
      setSelectedNote(params.note);
    }
    setCurrentScreen(screenName);
  };

  return (
    <View style={styles.container}>
      <StatusBar style={isUnlocked ? 'light' : 'dark'} />
      
      {/* Thanh tìm kiếm ngụy trang */}
      {!isUnlocked && currentScreen === 'NoteList' && (
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm kiếm ghi chú..."
            value={searchQuery}
            onChangeText={handleSearchChange}
            placeholderTextColor="#888"
          />
        </View>
      )}

      {/* Điều hướng logic màn hình */}
      {!isUnlocked ? (
        // Không gian ngụy trang (Public Mode)
        currentScreen === 'NoteList' ? (
          <NoteListScreen 
            navigation={{ navigate: (screen, params) => navigateTo(screen, params) }}
            onTriggerUnlock={() => setPasscodeModalVisible(true)} 
            filteredNotes={searchedNotes} // Truyền dữ liệu lọc ngụy trang
          />
        ) : (
          <View style={{ flex: 1 }}>
            <TouchableOpacity onPress={() => setCurrentScreen('NoteList')} style={styles.backButton}>
              <Text style={styles.backButtonText}>← Quay lại</Text>
            </TouchableOpacity>
            <NoteDetailScreen route={{ params: { note: selectedNote } }} />
          </View>
        )
      ) : (
        // Không gian ẩn bảo mật (Private Mode)
        currentScreen === 'VaultDashboard' || currentScreen === 'NoteList' || currentScreen === 'NoteDetail' ? (
          <View style={{ flex: 1, backgroundColor: '#121212' }}>
            <View style={styles.vaultHeader}>
              <TouchableOpacity 
                onPress={() => {
                  lock();
                  setCurrentScreen('NoteList');
                }} 
                style={styles.lockButton}
              >
                <Text style={styles.lockButtonText}>Khóa lại</Text>
              </TouchableOpacity>
            </View>
            <VaultDashboardScreen navigation={{ navigate: (screen) => navigateTo(screen) }} />
          </View>
        ) : currentScreen === 'PhotoVault' ? (
          <View style={{ flex: 1, backgroundColor: '#121212' }}>
            <TouchableOpacity onPress={() => setCurrentScreen('VaultDashboard')} style={styles.backButtonDark}>
              <Text style={styles.backButtonTextDark}>← Quay lại</Text>
            </TouchableOpacity>
            <PhotoVaultScreen />
          </View>
        ) : currentScreen === 'VideoVault' ? (
          <View style={{ flex: 1, backgroundColor: '#121212' }}>
            <TouchableOpacity onPress={() => setCurrentScreen('VaultDashboard')} style={styles.backButtonDark}>
              <Text style={styles.backButtonTextDark}>← Quay lại</Text>
            </TouchableOpacity>
            <VideoVaultScreen />
          </View>
        ) : null
      )}

      {/* Modal nhập passcode bí mật */}
      <PasscodeModal 
        visible={passcodeModalVisible}
        onClose={() => setPasscodeModalVisible(false)}
      />
    </View>
  );
}

// Bọc toàn bộ ứng dụng bằng AuthProvider để quản lý state xác thực
export default function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  searchContainer: {
    paddingTop: 50,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
  },
  searchInput: {
    height: 40,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    paddingHorizontal: 15,
    fontSize: 16,
    color: '#000',
  },
  backButton: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 10,
    backgroundColor: '#fff',
  },
  backButtonText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  backButtonDark: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 10,
    backgroundColor: '#121212',
  },
  backButtonTextDark: {
    fontSize: 16,
    color: '#FFD60A',
    fontWeight: 'bold',
  },
  vaultHeader: {
    paddingTop: 50,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    backgroundColor: '#121212',
  },
  lockButton: {
    backgroundColor: '#FF3B30',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  lockButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
