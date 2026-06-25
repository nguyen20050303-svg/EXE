import React, { createContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { checkPinStatus, setupPin, verifyPin } from '../services/api';

export const AuthContext = createContext();

const PASSCODE_KEY = 'HIDDER_MASTER_PASSCODE';

export const AuthProvider = ({ children }) => {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  // Kiểm tra cấu hình ban đầu khi mở ứng dụng
  useEffect(() => {
    checkInitialState();
  }, []);

  const checkInitialState = async () => {
    try {
      // 1. Kiểm tra trạng thái PIN từ Backend (DB MariaDB)
      const backendStatus = await checkPinStatus();
      setHasPin(backendStatus.hasPin);

      // 2. Kiểm tra khả năng xác thực sinh trắc học của thiết bị
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricAvailable(compatible && enrolled);
    } catch (error) {
      console.error('Lỗi kiểm tra cấu hình bảo mật:', error);
    }
  };

  // Lưu mã PIN mới lên cả Backend và Local SecureStore
  const setupPasscode = async (pin) => {
    try {
      const res = await setupPin(pin);
      if (res.error) {
        return false;
      }
      
      // Đồng thời lưu cục bộ phục vụ sinh trắc học offline
      await SecureStore.setItemAsync(PASSCODE_KEY, pin);
      setHasPin(true);
      return true;
    } catch (error) {
      console.error('Lỗi khi thiết lập mã PIN:', error);
      return false;
    }
  };

  // Xác minh mã PIN nhập vào thông qua Backend
  const verifyPasscode = async (pin) => {
    try {
      const res = await verifyPin(pin);
      if (res.success) {
        setIsUnlocked(true);
        // Đồng bộ cập nhật passcode cục bộ nếu cần
        await SecureStore.setItemAsync(PASSCODE_KEY, pin);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Lỗi xác thực mã PIN:', error);
      return false;
    }
  };

  // Xác thực bằng vân tay/khuôn mặt
  const authenticateBiometric = async () => {
    if (!biometricAvailable) return false;
    
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Xác thực để truy cập kho bảo mật',
        cancelLabel: 'Hủy bỏ',
        disableDeviceFallback: true,
      });

      if (result.success) {
        // Lấy mã PIN đã lưu cục bộ để gửi xác thực Backend (nếu cần thiết) hoặc unlock trực tiếp
        const savedPin = await SecureStore.getItemAsync(PASSCODE_KEY);
        if (savedPin) {
          const res = await verifyPin(savedPin);
          if (res.success) {
            setIsUnlocked(true);
            return true;
          }
        } else {
          // Fallback mở khóa offline nếu không kết nối được backend tạm thời
          setIsUnlocked(true);
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error('Lỗi xác thực sinh trắc học:', error);
      return false;
    }
  };

  // Khóa vùng bảo mật
  const lock = () => {
    setIsUnlocked(false);
  };

  return (
    <AuthContext.Provider
      value={{
        isUnlocked,
        hasPin,
        biometricAvailable,
        setupPasscode,
        verifyPasscode,
        authenticateBiometric,
        lock,
        checkInitialState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
