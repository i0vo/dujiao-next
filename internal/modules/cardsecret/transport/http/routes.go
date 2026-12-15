package cardsecrethttp

import (
	"errors"
	"strconv"

	cardsecretapp "github.com/dujiao-next/internal/modules/cardsecret/application"
	cardsecretdomain "github.com/dujiao-next/internal/modules/cardsecret/domain"
	"github.com/dujiao-next/internal/platform/http/ginutil"
	"github.com/dujiao-next/internal/platform/http/response"
	"github.com/gin-gonic/gin"
)

func RegisterAdminRoutes(admin gin.IRoutes, handler *AdminHandler) {
	if admin == nil || handler == nil {
		panic("card secret admin routes: required dependency is nil")
	}
	admin.POST("/card-secrets/batch", handler.CreateCardSecretBatch)
	admin.POST("/card-secrets/import", handler.ImportCardSecretCSV)
	admin.GET("/card-secrets", handler.GetCardSecrets)
	admin.PUT("/card-secrets/:id", handler.UpdateCardSecret)
	admin.PATCH("/card-secrets/batch-status", handler.BatchUpdateCardSecretStatus)
	admin.POST("/card-secrets/batch-delete", handler.BatchDeleteCardSecrets)
	admin.POST("/card-secrets/export", handler.ExportCardSecrets)
	admin.POST("/card-secrets/export-available", handler.ExportAvailableCardSecrets)
	admin.GET("/card-secrets/stats", handler.GetCardSecretStats)
	admin.GET("/card-secrets/batches", handler.GetCardSecretBatches)
	admin.GET("/card-secrets/template", handler.GetCardSecretTemplate)
}

type PublicChoiceReader interface {
	ListCardSecrets(cardsecretapp.ListCardSecretInput) ([]cardsecretdomain.Secret, int64, error)
}

// custom: Share safe inventory projection while preserving each API's response contract.
func PublicChoiceHandler(service PublicChoiceReader, success func(*gin.Context, interface{}), failure func(*gin.Context, int, string, error)) gin.HandlerFunc {
	if success == nil {
		success = response.Success
	}
	if failure == nil {
		failure = ginutil.RespondError
	}
	return func(c *gin.Context) {
		id, err := strconv.ParseUint(c.Query("product_id"), 10, 64)
		sku, skuErr := strconv.ParseUint(c.Query("sku_id"), 10, 64)
		page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
		if err != nil || skuErr != nil || id == 0 || sku == 0 || page < 1 || page > 1000000 {
			failure(c, response.CodeBadRequest, "error.card_secret_invalid", nil)
			return
		}
		rows, total, err := service.ListCardSecrets(cardsecretapp.ListCardSecretInput{PublicOnly: true, ProductID: uint(id), SKUID: uint(sku), Page: page})
		if err != nil {
			if errors.Is(err, cardsecretapp.ErrProductNotFound) {
				failure(c, response.CodeNotFound, "error.product_not_found", nil)
			} else if errors.Is(err, cardsecretapp.ErrInvalid) || errors.Is(err, cardsecretapp.ErrProductSKUInvalid) || errors.Is(err, cardsecretapp.ErrProductSKURequired) {
				failure(c, response.CodeBadRequest, "error.card_secret_invalid", nil)
			} else {
				failure(c, response.CodeInternal, "error.card_secret_fetch_failed", err)
			}
			return
		}
		type choice struct {
			ID         uint   `json:"id"`
			SKUID      uint   `json:"sku_id"`
			PublicInfo string `json:"public_info"`
		}
		items := make([]choice, 0, len(rows))
		for _, row := range rows {
			if row.CardSecretMode == "selectable" {
				items = append(items, choice{row.ID, row.SKUID, row.PublicInfo})
			}
		}
		success(c, gin.H{"items": items, "total": total})
	}
}
func RegisterPublicRoutes(public gin.IRoutes, service PublicChoiceReader) {
	public.GET("/card-choices", PublicChoiceHandler(service, nil, nil))
}
