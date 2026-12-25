package usecase

import (
	"context"
	"errors"
	"fmt"
	"net/mail"
	"strings"

	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/domain"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/pkg/jwt"
	"github.com/Kidist-Ayele/event-ticketing-system/backend/internal/pkg/password"
)

type AuthUseCase struct {
	users      domain.UserRepository
	jwtManager *jwt.Manager
}

type AuthResult struct {
	Token string
	User  *domain.User
}

func NewAuthUseCase(users domain.UserRepository, jwtManager *jwt.Manager) *AuthUseCase {
	return &AuthUseCase{
		users:      users,
		jwtManager: jwtManager,
	}
}

// Register creates a new attendee account. Clients can never self-assign organizer or staff roles.
func (uc *AuthUseCase) Register(ctx context.Context, name, email, plainPassword string) (*AuthResult, error) {
	name = strings.TrimSpace(name)
	email = strings.ToLower(strings.TrimSpace(email))

	if name == "" {
		return nil, fmt.Errorf("%w: name is required", domain.ErrInvalidInput)
	}
	if _, err := mail.ParseAddress(email); err != nil || !strings.Contains(email, ".") {
		return nil, fmt.Errorf("%w: valid email is required", domain.ErrInvalidInput)
	}
	if len(plainPassword) < 8 {
		return nil, fmt.Errorf("%w: password must be at least 8 characters", domain.ErrInvalidInput)
	}

	hash, err := password.Hash(plainPassword)
	if err != nil {
		return nil, fmt.Errorf("hash password: %w", err)
	}

	user := &domain.User{
		Name:         name,
		Email:        email,
		PasswordHash: hash,
		Role:         domain.RoleAttendee,
	}

	if err := uc.users.Create(ctx, user); err != nil {
		return nil, err
	}

	token, err := uc.jwtManager.Generate(user.ID, user.Role)
	if err != nil {
		return nil, fmt.Errorf("generate token: %w", err)
	}

	return &AuthResult{Token: token, User: user}, nil
}

// Login authenticates a user and returns the same error for unknown email and wrong password.
func (uc *AuthUseCase) Login(ctx context.Context, email, plainPassword string) (*AuthResult, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	if email == "" || plainPassword == "" {
		return nil, domain.ErrInvalidCreds
	}

	user, err := uc.users.FindByEmail(ctx, email)
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			return nil, domain.ErrInvalidCreds
		}
		return nil, err
	}

	if !password.Verify(user.PasswordHash, plainPassword) {
		return nil, domain.ErrInvalidCreds
	}

	token, err := uc.jwtManager.Generate(user.ID, user.Role)
	if err != nil {
		return nil, fmt.Errorf("generate token: %w", err)
	}

	return &AuthResult{Token: token, User: user}, nil
}

func (uc *AuthUseCase) GetProfile(ctx context.Context, userID string) (*domain.User, error) {
	return uc.users.FindByID(ctx, userID)
}
