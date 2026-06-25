package db

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	_ "github.com/go-sql-driver/mysql"
)

var DB *sql.DB

func InitDB() {
	user := os.Getenv("DB_USER")
	pass := os.Getenv("DB_PASSWORD")
	host := os.Getenv("DB_HOST")
	port := os.Getenv("DB_PORT")
	dbName := os.Getenv("DB_NAME")

	// 1. Kết nối không chỉ định DB trước để tạo Database nếu chưa tồn tại
	dsnWithoutDB := fmt.Sprintf("%s:%s@tcp(%s:%s)/", user, pass, host, port)
	dbTemp, err := sql.Open("mysql", dsnWithoutDB)
	if err != nil {
		log.Fatalf("Lỗi mở kết nối MariaDB ban đầu: %v", err)
	}
	defer dbTemp.Close()

	_, err = dbTemp.Exec(fmt.Sprintf("CREATE DATABASE IF NOT EXISTS `%s` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci", dbName))
	if err != nil {
		log.Fatalf("Lỗi tạo cơ sở dữ liệu %s: %v", dbName, err)
	}
	log.Printf("Đã chuẩn bị Database '%s' thành công.", dbName)

	// 2. Kết nối chính thức vào Database
	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?parseTime=true", user, pass, host, port, dbName)
	DB, err = sql.Open("mysql", dsn)
	if err != nil {
		log.Fatalf("Lỗi kết nối vào Database %s: %v", dbName, err)
	}

	if err = DB.Ping(); err != nil {
		log.Fatalf("Không thể kết nối đến Database %s: %v", dbName, err)
	}
	log.Println("Kết nối MariaDB thành công!")

	// 3. Khởi tạo cấu trúc các bảng tự động
	createTables()
}

func createTables() {
	queries := []string{
		// Bảng users
		`CREATE TABLE IF NOT EXISTS users (
			id INT AUTO_INCREMENT PRIMARY KEY,
			username VARCHAR(50) UNIQUE NOT NULL,
			public_password VARCHAR(255) NULL,
			secret_trigger VARCHAR(255) NOT NULL,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

		// Bảng public_notes
		`CREATE TABLE IF NOT EXISTS public_notes (
			id INT AUTO_INCREMENT PRIMARY KEY,
			user_id INT,
			title VARCHAR(255) NOT NULL,
			content TEXT,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
			FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

		// Bảng secret_notes
		`CREATE TABLE IF NOT EXISTS secret_notes (
			id INT AUTO_INCREMENT PRIMARY KEY,
			user_id INT,
			title VARCHAR(255) NOT NULL,
			content TEXT,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
			FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

		// Bảng hidden_files
		`CREATE TABLE IF NOT EXISTS hidden_files (
			id INT AUTO_INCREMENT PRIMARY KEY,
			user_id INT,
			file_name VARCHAR(255) NOT NULL,
			file_type VARCHAR(50) NOT NULL,
			encrypted_path VARCHAR(555) NOT NULL,
			file_size INT,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
	}

	for _, query := range queries {
		_, err := DB.Exec(query)
		if err != nil {
			log.Fatalf("Lỗi tạo bảng cơ sở dữ liệu: %v\nQuery: %s", err, query)
		}
	}
	log.Println("Đã khởi tạo/kiểm tra cấu trúc các bảng trong DB thành công.")
}
