package domain

import (
	"fmt"
	"strings"
)

// custom: Split only the first separator; private content may contain further separators.
func ParseSelectable(value string) (string, string, error) {
	public, secret, ok := strings.Cut(value, "---")
	public, secret = strings.TrimSpace(public), strings.TrimSpace(secret)
	if !ok || public == "" || secret == "" {
		return "", "", fmt.Errorf("invalid selectable card secret")
	}
	return public, secret, nil
}
func (s Secret) DeliveryContent() string {
	if s.CardSecretMode == "selectable" {
		return s.PublicInfo + "---" + s.Secret
	}
	return s.Secret
}
