package main

import (
	"database/sql"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	_ "github.com/lib/pq"
)

type checkInRequest struct {
	RegistrationID string `json:"registration_id"`
}

type checkInResponse struct {
	ID             string    `json:"id"`
	RegistrationID string    `json:"registration_id"`
	CheckedInAt    time.Time `json:"checked_in_at"`
}

func main() {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Fatal("DATABASE_URL is required")
	}

	db, err := sql.Open("postgres", dsn)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
	})
	mux.HandleFunc("POST /check-ins", func(w http.ResponseWriter, r *http.Request) {
		authorization := r.Header.Get("Authorization")
		token := strings.TrimPrefix(authorization, "Bearer ")
		if token == "" || token == authorization {
			http.Error(w, "Authentication required", http.StatusUnauthorized)
			return
		}

		var authenticated bool
		err := db.QueryRow(
			"SELECT EXISTS(SELECT 1 FROM sessions WHERE token = $1 AND expires_at > now())",
			token,
		).Scan(&authenticated)
		if err != nil {
			log.Printf("authentication: %v", err)
			http.Error(w, "Authentication failed", http.StatusInternalServerError)
			return
		}
		if !authenticated {
			http.Error(w, "Authentication required", http.StatusUnauthorized)
			return
		}

		var input checkInRequest
		if err := json.NewDecoder(r.Body).Decode(&input); err != nil || input.RegistrationID == "" {
			http.Error(w, "Invalid request", http.StatusBadRequest)
			return
		}

		var response checkInResponse
		err = db.QueryRow(
			"INSERT INTO check_ins (registration_id) VALUES ($1) RETURNING id, registration_id, checked_in_at",
			input.RegistrationID,
		).Scan(&response.ID, &response.RegistrationID, &response.CheckedInAt)
		if err != nil {
			log.Printf("check-in: %v", err)
			http.Error(w, "Check-in failed", http.StatusBadRequest)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(response); err != nil {
			log.Printf("response: %v", err)
		}
	})

	server := &http.Server{
		Addr:              "127.0.0.1:3002",
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
	}
	log.Printf("check-in engine listening on %s", server.Addr)
	log.Fatal(server.ListenAndServe())
}
