package domain

import "errors"

// Sentinel domain errors mapped to HTTP status codes in the delivery layer.
var (
	ErrNotFound          = errors.New("resource not found")
	ErrUnauthorized      = errors.New("authentication required")
	ErrInvalidCreds      = errors.New("invalid email or password")
	ErrForbidden         = errors.New("you do not have permission to perform this action")
	ErrEmailTaken        = errors.New("email is already registered")
	ErrInvalidInput      = errors.New("invalid input")
	ErrEventNotPublished   = errors.New("event is not published")
	ErrEventStarted        = errors.New("event has already started or ended")
	ErrInsufficientStock   = errors.New("not enough tickets remaining")
	ErrCapacityBelowSold    = errors.New("capacity cannot be lower than tickets already sold")
	ErrCannotUnpublishSold  = errors.New("cannot unpublish an event that already has sold tickets")
)
