package handlers

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"time"

	"backend/db"
	"backend/utils"
	"github.com/gin-gonic/gin"
)

// GetVaultFiles Lấy danh sách tệp tin ẩn
func GetVaultFiles(c *gin.Context) {
	fileType := c.Query("type") // "image" hoặc "video" (tùy chọn lọc)

	query := "SELECT id, file_name, file_type, file_size, created_at FROM hidden_files WHERE user_id = 1"
	var args []interface{}
	if fileType != "" {
		query += " AND file_type LIKE ?"
		args = append(args, fileType+"%")
	}
	query += " ORDER BY created_at DESC"

	rows, err := db.DB.Query(query, args...)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi lấy danh sách tệp tin bảo mật"})
		return
	}
	defer rows.Close()

	var files []gin.H
	for rows.Next() {
		var id, fileSize int
		var fileName, fileType, createdAt string
		if err := rows.Scan(&id, &fileName, &fileType, &fileSize, &createdAt); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi đọc dữ liệu tệp tin"})
			return
		}
		files = append(files, gin.H{
			"id":         id,
			"file_name":  fileName,
			"file_type":  fileType,
			"file_size":  fileSize,
			"created_at": createdAt,
			"url":        fmt.Sprintf("http://%s/api/vault/download/%d", c.Request.Host, id),
		})
	}

	if files == nil {
		files = []gin.H{}
	}

	c.JSON(http.StatusOK, files)
}

// UploadFile Tải lên, mã hóa AES-256 và lưu trữ tệp tin ẩn
func UploadFile(c *gin.Context) {
	file, header, err := c.Request.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Không tìm thấy file để upload"})
		return
	}
	defer file.Close()

	// 1. Đọc nội dung tệp tin
	fileBytes, err := io.ReadAll(file)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể đọc dữ liệu file"})
		return
	}

	// 2. Mã hóa dữ liệu file bằng AES-256
	encryptedBytes, err := utils.Encrypt(fileBytes)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi mã hóa tệp tin"})
		return
	}

	// 3. Tạo thư mục lưu trữ nếu chưa có
	vaultPath := os.Getenv("VAULT_PATH")
	if vaultPath == "" {
		vaultPath = "./vault_storage"
	}
	if err := os.MkdirAll(vaultPath, 0700); err != nil { // Quyền 700: Chỉ chủ sở hữu được đọc ghi
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi tạo thư mục lưu trữ"})
		return
	}

	// 4. Tạo tên file ngẫu nhiên đã mã hóa trên đĩa
	fileNameOnDisk := fmt.Sprintf("enc_%d_%s", time.Now().UnixNano(), header.Filename)
	fullPath := filepath.Join(vaultPath, fileNameOnDisk)

	// 5. Ghi tệp tin đã mã hóa xuống đĩa
	err = os.WriteFile(fullPath, encryptedBytes, 0600) // Quyền 600: Chỉ có quyền đọc/ghi file này
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi lưu file mã hóa xuống ổ đĩa"})
		return
	}

	// 6. Lưu thông tin metadata vào MariaDB
	fileType := header.Header.Get("Content-Type")
	if fileType == "" {
		fileType = "application/octet-stream"
	}

	res, err := db.DB.Exec(
		"INSERT INTO hidden_files (user_id, file_name, file_type, encrypted_path, file_size) VALUES (1, ?, ?, ?, ?)",
		header.Filename, fileType, fullPath, len(fileBytes),
	)
	if err != nil {
		// Xóa file trên đĩa nếu chèn DB lỗi
		os.Remove(fullPath)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi lưu thông tin file vào database"})
		return
	}

	lastID, _ := res.LastInsertId()

	c.JSON(http.StatusOK, gin.H{
		"message":   "Đã tải lên và mã hóa tệp tin thành công!",
		"file_id":   lastID,
		"file_name": header.Filename,
	})
}

// DownloadFile Giải mã file trên bộ nhớ và stream về Client
func DownloadFile(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID tệp tin không hợp lệ"})
		return
	}

	// 1. Tìm thông tin đường dẫn mã hóa từ DB
	var encryptedPath, fileName, fileType string
	err = db.DB.QueryRow("SELECT encrypted_path, file_name, file_type FROM hidden_files WHERE id = ?", id).Scan(&encryptedPath, &fileName, &fileType)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Không tìm thấy tệp tin trong hệ thống"})
		return
	}

	// 2. Đọc file đã mã hóa trên đĩa
	encryptedBytes, err := os.ReadFile(encryptedPath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Không thể đọc tệp tin lưu trữ"})
		return
	}

	// 3. Giải mã dữ liệu file
	decryptedBytes, err := utils.Decrypt(encryptedBytes)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Lỗi giải mã tệp tin"})
		return
	}

	// 4. Thiết lập Header và Stream file về Client
	c.Header("Content-Disposition", fmt.Sprintf("inline; filename=\"%s\"", fileName))
	c.Header("Content-Type", fileType)
	c.Header("Content-Length", strconv.Itoa(len(decryptedBytes)))
	c.Data(http.StatusOK, fileType, decryptedBytes)
}
