package app

import (
	"errors"
	"testing"

	"github.com/dujiao-next/internal/cache"
	"github.com/dujiao-next/internal/config"
)

func TestRuntimeModesRequireRedisBeforeDatabaseAssembly(t *testing.T) {
	for _, mode := range []string{ModeAll, ModeAPI, ModeWorker} {
		runner, err := BuildRunner(&config.Config{}, mode)
		if !errors.Is(err, cache.ErrUnavailable) || runner != nil {
			t.Fatalf("mode=%s runner=%v err=%v", mode, runner, err)
		}
	}
}
