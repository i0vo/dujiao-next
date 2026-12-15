package channelwiring

import (
	"testing"

	channeltransport "github.com/dujiao-next/internal/modules/channelapi/transport/http"
)

func TestSelectedCardIDsReachOrderService(t *testing.T) {
	got := createOrderServiceInput(channeltransport.CreateOrderInput{Items: []channeltransport.CreateOrderItem{{ProductID: 1, SKUID: 2, Quantity: 2, CardSecretIDs: []uint{31, 32}}}})
	if len(got.Items) != 1 || len(got.Items[0].CardSecretIDs) != 2 || got.Items[0].CardSecretIDs[1] != 32 {
		t.Fatalf("IDs dropped: %+v", got)
	}
}
