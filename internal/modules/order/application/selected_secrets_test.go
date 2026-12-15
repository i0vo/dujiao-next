package application

import (
	cardsecretcontract "github.com/dujiao-next/internal/modules/cardsecret/contract"
	cardsecretdomain "github.com/dujiao-next/internal/modules/cardsecret/domain"
	orderdomain "github.com/dujiao-next/internal/modules/order/domain"
	"testing"
)

type selectedSecretRepoStub struct {
	cardsecretcontract.Repository
	rows []cardsecretdomain.Secret
}

func (r selectedSecretRepoStub) ListByIDs(ids []uint) ([]cardsecretdomain.Secret, error) {
	return r.rows, nil
}
func TestSelectedOrderSecretsValidateIdentityAndCount(t *testing.T) {
	valid := cardsecretdomain.Secret{ID: 11, ProductID: 1, SKUID: 10, CardSecretMode: "selectable", Status: "available"}
	for _, tc := range []struct {
		name     string
		ids      []uint
		row      cardsecretdomain.Secret
		quantity int
		wantErr  bool
	}{
		{"valid", []uint{11}, valid, 1, false},
		{"missing", nil, valid, 1, true},
		{"duplicate", []uint{11, 11}, valid, 2, true},
		{"wrong product", []uint{11}, cardsecretdomain.Secret{ID: 11, ProductID: 2, SKUID: 10, CardSecretMode: "selectable", Status: "available"}, 1, true},
		{"wrong sku", []uint{11}, cardsecretdomain.Secret{ID: 11, ProductID: 1, SKUID: 20, CardSecretMode: "selectable", Status: "available"}, 1, true},
		{"reserved", []uint{11}, cardsecretdomain.Secret{ID: 11, ProductID: 1, SKUID: 10, CardSecretMode: "selectable", Status: "reserved"}, 1, true},
		{"wrong mode", []uint{11}, cardsecretdomain.Secret{ID: 11, ProductID: 1, SKUID: 10, CardSecretMode: "default", Status: "available"}, 1, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			_, err := selectedOrderSecrets(selectedSecretRepoStub{rows: []cardsecretdomain.Secret{tc.row}}, orderdomain.OrderItem{ProductID: 1, SKUID: 10, Quantity: tc.quantity, CardSecretMode: "selectable", CardSecretIDs: tc.ids})
			if (err != nil) != tc.wantErr {
				t.Fatalf("err=%v wantErr=%v", err, tc.wantErr)
			}
		})
	}
	merged, err := mergeCreateOrderItems([]CreateOrderItem{{ProductID: 1, SKUID: 10, Quantity: 1, CardSecretIDs: []uint{11}}, {ProductID: 1, SKUID: 10, Quantity: 1, CardSecretIDs: []uint{12}}})
	if err != nil || len(merged) != 1 || len(merged[0].CardSecretIDs) != 2 {
		t.Fatalf("merge lost choices: %+v %v", merged, err)
	}
}
