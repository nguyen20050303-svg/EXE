import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView } from 'react-native';

export default function VaultDashboardScreen({ navigation }) {
  // Giao diện không gian ẩn sau khi nhập đúng mật mã bí mật
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>Thư mục bảo mật</Text>
      <Text style={styles.subHeader}>Không gian ẩn an toàn</Text>

      <View style={styles.grid}>
        <TouchableOpacity 
          style={[styles.card, { backgroundColor: '#FF6B6B' }]}
          onPress={() => navigation.navigate('PhotoVault')}
        >
          <Text style={styles.cardTitle}>Hình ảnh</Text>
          <Text style={styles.cardDesc}>Kho ảnh riêng tư</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.card, { backgroundColor: '#4D96FF' }]}
          onPress={() => navigation.navigate('VideoVault')}
        >
          <Text style={styles.cardTitle}>Video</Text>
          <Text style={styles.cardDesc}>Kho video bảo mật</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212', // Dark mode cho không gian ẩn để tăng tính chuyên nghiệp
    padding: 20,
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 20,
  },
  subHeader: {
    fontSize: 14,
    color: '#aaa',
    marginBottom: 30,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  card: {
    width: '47%',
    padding: 20,
    borderRadius: 12,
    height: 150,
    justifyContent: 'flex-end',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  cardDesc: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
});
