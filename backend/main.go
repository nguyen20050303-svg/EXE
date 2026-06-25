package main

import (
	"log"
	"net/http"
	"os"

	"backend/db"
	"backend/handlers"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

// CORSMiddleware cấu hình cho phép ứng dụng di động truy cập API (Cross-Origin)
func CORSMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}

		c.Next()
	}
}

func main() {
	// 1. Tải cấu hình từ file .env
	err := godotenv.Load()
	if err != nil {
		log.Println("Cảnh báo: Không tìm thấy file .env, sử dụng cấu hình mặc định.")
	}

	// 2. Khởi tạo Database MariaDB (Tự động kiểm tra và tạo bảng)
	db.InitDB()

	// 3. Khởi tạo Gin Engine
	r := gin.Default()
	r.Use(CORSMiddleware())

	// Đảm bảo kích thước file tải lên tối đa được nâng cao (ví dụ: 100MB cho video)
	r.MaxMultipartMemory = 100 << 20

	// 4. Thiết lập các API Endpoints
	api := r.Group("/api")
	{
		// Cổng tìm kiếm ngụy trang (Trigger mở không gian ẩn)
		api.POST("/search", handlers.SearchAndAuth)

		// Xác thực mã PIN
		auth := api.Group("/auth")
		{
			auth.GET("/status", handlers.CheckPinStatus)
			auth.POST("/setup", handlers.SetupPIN)
			auth.POST("/verify", handlers.VerifyPIN)
		}

		// Ghi chú (Notes)
		notes := api.Group("/notes")
		{
			notes.GET("/public", handlers.GetPublicNotes)
			notes.POST("/public", handlers.CreatePublicNote)
			notes.GET("/secret", handlers.GetSecretNotes)
			notes.POST("/secret", handlers.CreateSecretNote)
		}

		// Kho lưu trữ (Vault Media Files)
		vault := api.Group("/vault")
		{
			vault.GET("/files", handlers.GetVaultFiles)
			vault.POST("/upload", handlers.UploadFile)
			vault.GET("/download/:id", handlers.DownloadFile)
		}
	}

	// 5. Khởi động Web Server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("Server đang chạy tại cổng http://localhost:%s\n", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Lỗi khởi động Server: %v", err)
	}
}
