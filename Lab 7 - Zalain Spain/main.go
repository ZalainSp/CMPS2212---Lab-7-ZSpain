package main

import (
	"encoding/json"
	"log/slog"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"
)

// ---------------------------------------------------------------------------
// Domain
// ---------------------------------------------------------------------------
type User struct {
	ID    int    `json:"id"`
	Name  string `json:"name"`
	Email string `json:"email"`
}

type Registration struct {
	ID        int    `json:"id"`
	EventDate string `json:"event_date"`
	Tickets   int    `json:"tickets"`
}

// ---------------------------------------------------------------------------
// Application
// ---------------------------------------------------------------------------
type application struct {
	logger        *slog.Logger
	mu            sync.Mutex
	users         []User
	nextUserID    int
	registrations []Registration
	nextRegID     int
}

// ---------------------------------------------------------------------------
// Handlers
// ---------------------------------------------------------------------------
func (app *application) createUser(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Name  string `json:"name"`
		Email string `json:"email"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		http.Error(w, "invalid JSON body", http.StatusBadRequest)
		return
	}

	input.Name = strings.TrimSpace(input.Name)
	input.Email = strings.ToLower(strings.TrimSpace(input.Email))

	if input.Name == "" || input.Email == "" {
		http.Error(w, "name and email are required", http.StatusBadRequest)
		return
	}

	app.mu.Lock()
	app.nextUserID++
	user := User{ID: app.nextUserID, Name: input.Name, Email: input.Email}
	app.users = append(app.users, user)
	app.mu.Unlock()

	app.logger.Info("user created", "id", user.ID, "name", user.Name)
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(user)
}

func (app *application) listUsers(w http.ResponseWriter, r *http.Request) {
	app.mu.Lock()
	users := make([]User, len(app.users))
	copy(users, app.users)
	app.mu.Unlock()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(users)
}

// ---------------------------------------------------------------------------
// Registration handlers
// ---------------------------------------------------------------------------
func (app *application) createRegistration(w http.ResponseWriter, r *http.Request) {
	var input struct {
		EventDate string `json:"event_date"`
		Tickets   int    `json:"tickets"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		http.Error(w, "invalid JSON body", http.StatusBadRequest)
		return
	}

	//validate date
	input.EventDate = strings.TrimSpace(input.EventDate)
	eventDate, err := time.Parse("2006-01-02", input.EventDate)
	if err != nil {
		http.Error(w, "event_date must be YYYY-MM-DD", http.StatusBadRequest)
		return
	}
	if !eventDate.After(time.Now().Truncate(24 * time.Hour)) {
		http.Error(w, "event_date must be a future date", http.StatusBadRequest)
		return
	}

	//validate tickets
	if input.Tickets < 1 || input.Tickets > 5 {
		http.Error(w, "tickets must be between 1 and 5", http.StatusBadRequest)
		return
	}

	app.mu.Lock()
	app.nextRegID++
	reg := Registration{ID: app.nextRegID, EventDate: input.EventDate, Tickets: input.Tickets}
	app.registrations = append(app.registrations, reg)
	app.mu.Unlock()

	app.logger.Info("registration created", "id", reg.ID, "date", reg.EventDate, "tickets", reg.Tickets)
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(reg)
}

func (app *application) listRegistrations(w http.ResponseWriter, r *http.Request) {
	app.mu.Lock()
	regs := make([]Registration, len(app.registrations))
	copy(regs, app.registrations)
	app.mu.Unlock()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(regs)
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
func main() {
	logger := slog.New(slog.NewTextHandler(os.Stdout, nil))

	app := &application{
		logger:        logger,
		users:         []User{},
		registrations: []Registration{},
	}

	mux := http.NewServeMux()

	mux.HandleFunc("POST /api/users", app.createUser)
	mux.HandleFunc("GET /api/users", app.listUsers)

	mux.HandleFunc("POST /api/registrations", app.createRegistration)
	mux.HandleFunc("GET /api/registrations", app.listRegistrations)

	fs := http.FileServer(http.Dir("./static"))
	mux.Handle("/", fs)

	addr := ":4000"
	logger.Info("starting server", "addr", addr)

	err := http.ListenAndServe(addr, mux)
	logger.Error(err.Error())
	os.Exit(1)
}
