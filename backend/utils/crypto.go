package utils

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"fmt"
	"io"
)

// Khóa mã hóa tĩnh AES-256 (32 bytes) dùng cho mục đích Demo/Local.
// Trong thực tế, khóa này có thể được sinh động từ mật mã của User.
var AESKey = []byte("hidder_super_secure_key_32bytes!")

// Encrypt mã hóa dữ liệu byte bằng thuật toán AES-GCM
func Encrypt(plaintext []byte) ([]byte, error) {
	block, err := aes.NewCipher(AESKey)
	if err != nil {
		return nil, err
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}

	nonce := make([]byte, gcm.NonceSize())
	if _, err = io.ReadFull(rand.Reader, nonce); err != nil {
		return nil, err
	}

	// Seal trả về ciphertext bao gồm cả nonce ở đầu
	ciphertext := gcm.Seal(nonce, nonce, plaintext, nil)
	return ciphertext, nil
}

// Decrypt giải mã dữ liệu mã hóa bằng thuật toán AES-GCM
func Decrypt(ciphertext []byte) ([]byte, error) {
	block, err := aes.NewCipher(AESKey)
	if err != nil {
		return nil, err
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}

	nonceSize := gcm.NonceSize()
	if len(ciphertext) < nonceSize {
		return nil, fmt.Errorf("dữ liệu mã hóa quá ngắn")
	}

	nonce, actualCiphertext := ciphertext[:nonceSize], ciphertext[nonceSize:]
	plaintext, err := gcm.Open(nil, nonce, actualCiphertext, nil)
	if err != nil {
		return nil, err
	}

	return plaintext, nil
}
