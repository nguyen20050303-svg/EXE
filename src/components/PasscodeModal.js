import React, { useState, useEffect, useContext } from 'react';
import { StyleSheet, Text, View, Modal, TouchableOpacity, Alert } from 'react-native';
import { AuthContext } from '../context/AuthContext';

export default function PasscodeModal({ visible, onClose }) {
  const { hasPin, verifyPasscode, setupPasscode, authenticateBiometric, biometricAvailable } = useContext(AuthContext);
  const [pin, setPin] = useState('');
  const [setupStep, setSetupStep] = useState(1); // 1: Nhập PIN mới, 2: Xác nhận lại PIN mới
  const [tempPin, setTempPin] = useState('');

  // Tự động kích hoạt sinh trắc học khi mở modal và đã cấu hình mã PIN
  useEffect(() => {
    if (visible && hasPin && biometricAvailable) {
      triggerBiometric();
    }
  }, [visible, hasPin, biometricAvailable]);

  const triggerBiometric = async () => {
    const success = await authenticateBiometric();
    if (success) {
      onClose();
    }
  };

  const handleKeyPress = async (num) => {
    if (pin.length >= 4) return;
    const newPin = pin + num;
    setPin(newPin);

    // Khi nhập đủ 4 ký số
    if (newPin.length === 4) {
      if (hasPin) {
        // Chế độ xác thực
        const success = await verifyPasscode(newPin);
        if (success) {
          setPin('');
          onClose();
        } else {
          Alert.alert('Lỗi', 'Mã PIN không chính xác. Vui lòng nhập lại!');
          setPin('');
        }
      } else {
        // Chế độ cài đặt PIN lần đầu
        if (setupStep === 1) {
          setTempPin(newPin);
          setPin('');
          setSetupStep(2);
        } else if (setupStep === 2) {
          if (newPin === tempPin) {
            await setupPasscode(newPin);
            Alert.alert('Thành công', 'Đã thiết lập mã PIN bảo mật thành công!');
            setPin('');
            setSetupStep(1);
            onClose();
          } else {
            Alert.alert('Lỗi', 'Mã PIN xác nhận không khớp. Vui lòng thử lại!');
            setPin('');
            setSetupStep(1);
          }
        }
      }
    }
  };

  const handleDelete = () => {
    setPin(pin.slice(0, -1));
  };

  const handleCancel = () => {
    setPin('');
    setSetupStep(1);
    onClose();
  };

  // Các chấm tròn biểu thị độ dài mã PIN đã nhập
  const renderDots = () => {
    return (
      <View style={styles.dotsContainer}>
        {[1, 2, 3, 4].map((dot, index) => (
          <View
            key={index}
            style={[
              styles.dot,
              pin.length > index ? styles.dotFilled : styles.dotEmpty,
            ]}
          />
        ))}
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.title}>
            {!hasPin
              ? setupStep === 1
                ? 'Thiết lập mã PIN mới'
                : 'Xác nhận mã PIN của bạn'
              : 'Yêu cầu mã PIN ẩn'}
          </Text>
          <Text style={styles.subTitle}>
            {!hasPin
              ? 'Mã PIN này dùng để mở không gian bảo mật.'
              : 'Nhập mã để truy cập thư mục bí mật.'}
          </Text>

          {renderDots()}

          {/* Bàn phím số thiết kế cao cấp */}
          <View style={styles.keypad}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <TouchableOpacity
                key={num}
                style={styles.key}
                onPress={() => handleKeyPress(num.toString())}
              >
                <Text style={styles.keyText}>{num}</Text>
              </TouchableOpacity>
            ))}

            {/* Hàng cuối cùng của bàn phím */}
            <TouchableOpacity style={styles.key} onPress={handleCancel}>
              <Text style={[styles.keyText, styles.actionText]}>Hủy</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.key}
              onPress={() => handleKeyPress('0')}
            >
              <Text style={styles.keyText}>0</Text>
            </TouchableOpacity>

            {hasPin && biometricAvailable ? (
              <TouchableOpacity style={styles.key} onPress={triggerBiometric}>
                <Text style={[styles.keyText, styles.actionText, { fontSize: 13 }]}>Sinh trắc</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.key} onPress={handleDelete}>
                <Text style={[styles.keyText, styles.actionText]}>Xóa</Text>
              </TouchableOpacity>
            )}
          </View>
          
          {/* Nút xóa dự phòng nếu dùng vân tay ở hàng cuối */}
          {hasPin && biometricAvailable && (
            <TouchableOpacity style={styles.deleteLink} onPress={handleDelete}>
              <Text style={styles.deleteLinkText}>Xóa số cuối</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1E1E1E',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 30,
    alignItems: 'center',
    paddingBottom: 50,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 10,
  },
  subTitle: {
    fontSize: 14,
    color: '#AAA',
    marginBottom: 35,
    textAlign: 'center',
  },
  dotsContainer: {
    flexDirection: 'row',
    marginBottom: 40,
    justifyContent: 'center',
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginHorizontal: 15,
  },
  dotEmpty: {
    borderWidth: 2,
    borderColor: '#555',
  },
  dotFilled: {
    backgroundColor: '#FFD60A', // Màu vàng sang trọng
  },
  keypad: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  key: {
    width: '30%',
    height: 75,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 8,
    borderRadius: 40,
    backgroundColor: '#2A2A2A',
  },
  keyText: {
    fontSize: 26,
    color: '#FFF',
    fontWeight: '600',
  },
  actionText: {
    fontSize: 16,
    color: '#8E8E93',
  },
  deleteLink: {
    marginTop: 20,
  },
  deleteLinkText: {
    color: '#8E8E93',
    fontSize: 14,
  },
});
