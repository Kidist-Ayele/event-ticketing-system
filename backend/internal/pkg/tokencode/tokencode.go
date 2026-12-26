package tokencode

import (
	"crypto/rand"
	"encoding/base32"
	"fmt"
	"strings"
)

// NoPadding base32 using uppercase alphanumeric chars for easy manual typing at entrances.
var encoder = base32.StdEncoding.WithPadding(base32.NoPadding)

// Generate creates a cryptographically random, unguessable ticket code
// formatted as TKT-XXXX-XXXX-XXXX-XXXX (80 bits of entropy).
func Generate() (string, error) {
	buf := make([]byte, 10)
	if _, err := rand.Read(buf); err != nil {
		return "", fmt.Errorf("generate random bytes: %w", err)
	}
	raw := strings.ToUpper(encoder.EncodeToString(buf))
	return fmt.Sprintf("TKT-%s-%s-%s-%s", raw[0:4], raw[4:8], raw[8:12], raw[12:16]), nil
}
