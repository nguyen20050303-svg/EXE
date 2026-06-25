package handlers

import (
	"encoding/base64"
	"net/http"

	"backend/db"
	"backend/utils"
	"github.com/gin-gonic/gin"
)

type NoteRequest struct {
	Title   string `json:"title" binding:"required"`
	Content string `json:"content" binding:"required"`
}

// ------------------ PUBLIC NOTES (Ngụy trang) ------------------

func GetPublicNotes(c *gin.Context) {
	rows, err := db.DB.Query("SELECT id, title, content, updated_at FROM public_notes ORDER BY updated_at DESC")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi lấy danh sách ghi chú công khai"})
		return
	}
	defer rows.Close()

	var notes []gin.H
	for rows.Next() {
		var id int
		var title, content, updatedAt string
		if err := rows.Scan(&id, &title, &content, &updatedAt); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi đọc dữ liệu ghi chú"})
			return
		}
		notes = append(notes, gin.H{
			"id":         id,
			"title":      title,
			"summary":    content, // React Native mong đợi trường summary hoặc content
			"updated_at": updatedAt,
		})
	}

	if notes == nil {
		notes = []gin.H{}
	}

	c.JSON(http.StatusOK, notes)
}

func CreatePublicNote(c *gin.Context) {
	var req NoteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dữ liệu ghi chú không hợp lệ"})
		return
	}

	// Lưu ghi chú công khai (mặc định cho user_id = 1 - admin)
	_, err := db.DB.Exec("INSERT INTO public_notes (user_id, title, content) VALUES (1, ?, ?)", req.Title, req.Content)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi lưu ghi chú vào DB"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Tạo ghi chú thành công!"})
}

// ------------------ SECRET NOTES (Không gian ẩn - Mã hóa AES-256) ------------------

func GetSecretNotes(c *gin.Context) {
	rows, err := db.DB.Query("SELECT id, title, content, updated_at FROM secret_notes ORDER BY updated_at DESC")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi lấy danh sách ghi chú bảo mật"})
		return
	}
	defer rows.Close()

	var notes []gin.H
	for rows.Next() {
		var id int
		var title, encryptedContentB64, updatedAt string
		if err := rows.Scan(&id, &title, &encryptedContentB64, &updatedAt); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi đọc dữ liệu ghi chú bảo mật"})
			return
		}

		// Giải mã nội dung ghi chú
		encryptedBytes, err := base64.StdEncoding.DecodeString(encryptedContentB64)
		var decryptedContent string
		if err == nil {
			decryptedBytes, decryptErr := utils.Decrypt(encryptedBytes)
			if decryptErr == nil {
				decryptedContent = string(decryptedBytes)
			} else {
				decryptedContent = "[Lỗi giải mã nội dung]"
			}
		} else {
			decryptedContent = "[Lỗi định dạng dữ liệu]"
		}

		notes = append(notes, gin.H{
			"id":         id,
			"title":      title,
			"content":    decryptedContent,
			"updated_at": updatedAt,
		})
	}

	if notes == nil {
		notes = []gin.H{}
	}

	c.JSON(http.StatusOK, notes)
}

func CreateSecretNote(c *gin.Context) {
	var req NoteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dữ liệu ghi chú bảo mật không hợp lệ"})
		return
	}

	// Mã hóa nội dung bằng AES-256 trước khi đưa vào Database
	encryptedBytes, err := utils.Encrypt([]byte(req.Content))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi mã hóa ghi chú"})
		return
	}
	encryptedContentB64 := base64.StdEncoding.EncodeToString(encryptedBytes)

	_, err = db.DB.Exec("INSERT INTO secret_notes (user_id, title, content) VALUES (1, ?, ?)", req.Title, encryptedContentB64)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi lưu ghi chú bảo mật"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Đã lưu trữ ghi chú bí mật an toàn!"})
}
