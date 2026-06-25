import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  FlatList, 
  TouchableOpacity, 
  TouchableWithoutFeedback,
  Modal,
  TextInput,
  Button,
  ActivityIndicator,
  Alert
} from 'react-native';
import { getPublicNotes, createPublicNote } from '../../services/api';
import { formatDate } from '../../utils/helpers';

export default function NoteListScreen({ navigation, onTriggerUnlock, filteredNotes }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tapCount, setTapCount] = useState(0);
  const [lastTap, setLastTap] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  
  // Danh sách ghi chú hiển thị (Ưu tiên kết quả tìm kiếm ngụy trang từ prop)
  const displayNotes = filteredNotes !== null ? filteredNotes : notes;
  
  // State cho ghi chú mới
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    setLoading(true);
    const data = await getPublicNotes();
    setNotes(data);
    setLoading(false);
  };

  const handleHeaderTap = () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 1000;
    
    if (now - lastTap < DOUBLE_TAP_DELAY) {
      const newCount = tapCount + 1;
      setTapCount(newCount);
      if (newCount >= 4) {
        setTapCount(0);
        onTriggerUnlock();
      }
    } else {
      setTapCount(1);
    }
    setLastTap(now);
  };

  const handleHeaderLongPress = () => {
    onTriggerUnlock();
  };

  const handleCreateNote = async () => {
    if (!newTitle.trim() || !newContent.trim()) {
      Alert.alert('Thông báo', 'Vui lòng điền đầy đủ Tiêu đề và Nội dung!');
      return;
    }

    setSubmitting(true);
    const res = await createPublicNote(newTitle, newContent);
    setSubmitting(false);

    if (res.error) {
      Alert.alert('Lỗi', 'Không thể lưu ghi chú vào Server.');
    } else {
      setNewTitle('');
      setNewContent('');
      setModalVisible(false);
      loadNotes(); // Tải lại danh sách
    }
  };

  return (
    <View style={styles.container}>
      {/* Header chứa cử chỉ ẩn và nút thêm ghi chú */}
      <View style={styles.headerContainer}>
        <TouchableWithoutFeedback 
          onPress={handleHeaderTap}
          onLongPress={handleHeaderLongPress}
          delayLongPress={2000}
        >
          <View>
            <Text style={styles.header}>Ghi chú</Text>
          </View>
        </TouchableWithoutFeedback>

        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={displayNotes}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.noteItem}
              onPress={() => navigation.navigate('NoteDetail', { note: item })}
            >
              <Text style={styles.noteTitle}>{item.title}</Text>
              <Text style={styles.noteDate}>{formatDate(item.updated_at)}</Text>
              <Text style={styles.noteSummary} numberOfLines={1}>{item.summary}</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Chưa có ghi chú nào. Hãy nhấn nút "+" để tạo!</Text>
          }
        />
      )}

      {/* Modal thêm ghi chú công khai ngụy trang */}
      <Modal visible={modalVisible} animationType="slide">
        <View style={styles.modalContainer}>
          <Text style={styles.modalTitle}>Tạo ghi chú mới</Text>
          
          <TextInput
            style={styles.inputTitle}
            placeholder="Tiêu đề"
            value={newTitle}
            onChangeText={setNewTitle}
            maxLength={100}
          />
          
          <TextInput
            style={styles.inputContent}
            placeholder="Nội dung ghi chú..."
            value={newContent}
            onChangeText={setNewContent}
            multiline={true}
            numberOfLines={10}
            textAlignVertical="top"
          />

          <View style={styles.btnGroup}>
            <TouchableOpacity 
              style={[styles.btn, styles.btnCancel]} 
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.btnTextCancel}>Hủy</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.btn, styles.btnSave]} 
              onPress={handleCreateNote}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={styles.btnTextSave}>Lưu lại</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 60,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: -2,
  },
  noteItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  noteTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#222',
  },
  noteDate: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  noteSummary: {
    fontSize: 14,
    color: '#666',
    marginTop: 6,
  },
  emptyText: {
    textAlign: 'center',
    color: '#888',
    marginTop: 55,
    fontSize: 16,
  },
  modalContainer: {
    flex: 1,
    padding: 25,
    paddingTop: 60,
    backgroundColor: '#FFF',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#222',
  },
  inputTitle: {
    height: 50,
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    paddingHorizontal: 15,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
  },
  inputContent: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    marginBottom: 25,
  },
  btnGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  btn: {
    width: '47%',
    height: 50,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnCancel: {
    backgroundColor: '#F0F0F2',
  },
  btnSave: {
    backgroundColor: '#007AFF',
  },
  btnTextCancel: {
    color: '#555',
    fontWeight: 'bold',
    fontSize: 16,
  },
  btnTextSave: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
