package cache

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/dujiao-next/internal/config"
)

func TestRedisRequiredAndLockFailsClosed(t *testing.T) {
	oldClient, oldEnabled, oldPrefix := redisClient, redisEnabled, redisPrefix
	t.Cleanup(func() { redisClient, redisEnabled, redisPrefix = oldClient, oldEnabled, oldPrefix })
	for _, cfg := range []*config.RedisConfig{nil, {Enabled: false}} {
		if err := InitRedis(cfg); !errors.Is(err, ErrUnavailable) {
			t.Fatalf("disabled Redis accepted: %v", err)
		}
		unlock, err := AcquireLock(context.Background(), "required", time.Second)
		if !errors.Is(err, ErrUnavailable) || unlock != nil {
			t.Fatalf("lock bypassed: %v", err)
		}
	}
}
