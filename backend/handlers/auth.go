package handlers

import (
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"net/http"

	"backend/db"
	"github.com/gin-gonic/gin"
)

type PinRequest struct {
	Pin string `json:"pin" binding:"required"`
}

// HashPIN băm mã PIN bằng SHA-256 để bảo mật trong Database
func HashPIN(pin string) string {
	hash := sha256.Sum256([]byte(pin))
	return hex.EncodeToString(hash[:])
}

// SetupPIN cấu hình mã PIN bí mật lần đầu
func SetupPIN(c *gin.Context) {
	var req PinRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dữ liệu PIN không hợp lệ"})
		return
	}

	hashedPin := HashPIN(req.Pin)

	// Lấy hoặc tạo tài khoản mặc định (ID = 1, Username = "admin")
	var existingID int
	err := db.DB.QueryRow("SELECT id FROM users WHERE username = 'admin'").Scan(&existingID)
	
	if err == sql.ErrNoRows {
		// Thêm mới nếu chưa có
		_, err = db.DB.Exec("INSERT INTO users (username, secret_trigger) VALUES ('admin', ?)", hashedPin)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi khi lưu mã PIN mới"})
			return
		}
	} else if err == nil {
		// Cập nhật nếu đã có
		_, err = db.DB.Exec("UPDATE users SET secret_trigger = ? WHERE username = 'admin'", hashedPin)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi khi cập nhật mã PIN"})
			return
		}
	} else {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn cơ sở dữ liệu"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Thiết lập mã PIN thành công!"})
}

// VerifyPIN kiểm tra mã PIN truyền lên có khớp với DB hay không
func VerifyPIN(c *gin.Context) {
	var req PinRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dữ liệu PIN không hợp lệ"})
		return
	}

	var savedHash string
	err := db.DB.QueryRow("SELECT secret_trigger FROM users WHERE username = 'admin'").Scan(&savedHash)
	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Chưa thiết lập mã PIN ban đầu. Hãy thiết lập trước!"})
		return
	} else if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi kiểm tra Database"})
		return
	}

	inputHash := HashPIN(req.Pin)
	if savedHash == inputHash {
		c.JSON(http.StatusOK, gin.H{"success": true, "message": "Mã xác thực hợp lệ"})
	} else {
		c.JSON(http.StatusUnauthorized, gin.H{"success": false, "message": "Mã PIN không chính xác"})
	}
}

// CheckPinStatus kiểm tra xem hệ thống đã cài đặt mã PIN chưa
func CheckPinStatus(c *gin.Context) {
	var count int
	err := db.DB.QueryRow("SELECT COUNT(*) FROM users").Scan(&count)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi kiểm tra trạng thái PIN"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"hasPin": count > 0})
}

type SearchRequest struct {
	Query string `json:"query" binding:"required"`
}

// SearchAndAuth xử lý tìm kiếm ngụy trang kết hợp kích hoạt không gian ẩn
func SearchAndAuth(c *gin.Context) {
	var req SearchRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dữ liệu tìm kiếm không hợp lệ"})
		return
	}

	// 1. Kiểm tra xem chuỗi tìm kiếm có khớp với mã PIN ẩn hay không
	var savedHash string
	err := db.DB.QueryRow("SELECT secret_trigger FROM users WHERE username = 'admin'").Scan(&savedHash)
	
	// Nếu tìm thấy mã PIN và hash của query khớp với mã PIN
	if err == nil {
		inputHash := HashPIN(req.Query)
		if savedHash == inputHash {
			// TRẢ VỀ CỜ MỞ KHÓA KHÔNG GIAN ẨN
			c.JSON(http.StatusOK, gin.H{
				"space":   "PRIVATE",
				"token":   "session_token_placeholder_aes_jwt",
				"message": "Không gian ẩn đã được mở khóa",
			})
			return
		}
	}

	// 2. Nếu KHÔNG KHỚP, tìm kiếm các ghi chú công khai trong database (Trả về kết quả ngụy trang)
	rows, err := db.DB.Query(
		"SELECT id, title, content, updated_at FROM public_notes WHERE title LIKE ? OR content LIKE ? ORDER BY updated_at DESC",
		"%"+req.Query+"%", "%"+req.Query+"%",
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi truy vấn tìm kiếm ghi chú"})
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
			"summary":    content,
			"updated_at": updatedAt,
		})
	}

	if notes == nil {
		notes = []gin.H{}
	}

	// Trả về kết quả ngụy trang dưới dạng PUBLIC
	c.JSON(http.StatusOK, gin.H{
		"space": "PUBLIC",
		"notes": notes,
	})
}

