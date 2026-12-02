package repository

import (
	"context"

	"github.com/tijanadmi/ugo_evid/models"
)

type Store interface {
	ExportOpenContracts(ctx context.Context, orgID int, supplier string, responsible ...string) ([]models.UgoEvidProsireni, error)
	ExportClosedContracts(ctx context.Context, orgID int, supplier string, responsible ...string) ([]models.UgoEvidProsireni, error)
	GetCalendar(context.Context, int) (*models.CalendarYear, error)
	ChangeCalendar(context.Context, int, models.CalendarChange) error
	GetTracking(context.Context, int) (*models.TrackingData, error)
	PreviewPeriods(context.Context, int, string) ([]models.TrackingItem, error)
	SaveTracking(context.Context, int, int, int, string, models.TrackingChange) error
	ListReminders(context.Context, int) ([]models.Reminder, error)
	MaintenanceLock(context.Context, int, int, int, string, string) (*models.EditLock, error)
	UpdateMaintenance(context.Context, int, models.Maintenance, int, int) error
	ListContractTypes(context.Context) ([]models.ContractType, error)
	GetContractSettings(context.Context, int) (*models.ContractSettings, error)
	SetContractType(context.Context, int, int, int64, int, int) error
	CreateMaintenance(context.Context, int, models.Maintenance, int, int) error
	ListDocumentTypes(ctx context.Context) ([]models.DocumentType, error)
	ListDocuments(ctx context.Context, contractID int) ([]models.Document, error)
	GetDocument(ctx context.Context, id int) (*models.Document, error)
	DocumentFolder(ctx context.Context, contractID int, proposed string) (string, error)
	ReserveDocument(ctx context.Context, doc *models.Document) error
	FinalizeDocument(ctx context.Context, id int) error
	DocumentLock(ctx context.Context, id, userID int, action, token string) (*models.EditLock, error)
	ChangeDocument(ctx context.Context, doc *models.Document, userID int, token string, remove bool) error

	GetUnregisteredContracts(ctx context.Context, orgID, offset, limit int, filter string) ([]models.ContractChoice, int, error)
	PrepareContractRegistration(ctx context.Context, id, orgID int) (*models.ContractPreparation, error)
	RegisterContract(ctx context.Context, req models.RegisterContract, orgID, userID int) (*models.UgoEvid, error)
	GetUserOrganization(ctx context.Context, username, activeStatus string) (int, error)
	GetPartnersPaged(ctx context.Context, orgID, offset, limit int, naziv string) ([]models.Partner, int, error)
	CanManagePartner(ctx context.Context, orgID, supplierID int) (bool, error)
	ContactLock(ctx context.Context, id, userID int, action, token string) (*models.EditLock, error)
	GetUgoEvidProsireniPaged(ctx context.Context, open bool, offset, limit, orgID int, supplier string, responsible ...string) ([]models.UgoEvidProsireni, int, error)
	GetUgoEvidProsireniByID(ctx context.Context, id int) (models.UgoEvidProsireni, error)
	GetUserByUsername(ctx context.Context, username string) (*models.User, error)
	InsertUser(ctx context.Context, user *models.User) (*models.User, error)

	GetSapUgovoriPaged(ctx context.Context, offset, limit int, dobavljacNaziv string) ([]*models.SapUgovor, int, error)
	GetOdgLicaForUgovor(ctx context.Context, ugovorID int) ([]models.SapOdglica, error)

	GetUgoOrgById(ctx context.Context, id int) (*models.UgoOrg, error)
	GetUgoOrgPaged(ctx context.Context, offset, limit int, filter string) ([]*models.UgoOrg, int, error)
	InsertUgoOrg(ctx context.Context, org *models.UgoOrg) (*models.UgoOrg, error)
	UpdateUgoOrg(ctx context.Context, org *models.UgoOrg) (*models.UgoOrg, error)
	DeleteUgoOrgById(ctx context.Context, id int) error

	GetUgoDobLicaRoleById(ctx context.Context, id int) (*models.UgoDobLicaRola, error)
	GetUgoDobLicaRolePaged(ctx context.Context, offset, limit int, filter string) ([]*models.UgoDobLicaRola, int, error)
	InsertUgoDobLicaRole(ctx context.Context, m *models.UgoDobLicaRola) (*models.UgoDobLicaRola, error)
	UpdateUgoDobLicaRole(ctx context.Context, m *models.UgoDobLicaRola) (*models.UgoDobLicaRola, error)
	DeleteUgoDobLicaRoleById(ctx context.Context, id int) error

	GetUgoDobLiceById(ctx context.Context, id int) (*models.UgoDobLice, error)
	GetUgoDobLicePaged(ctx context.Context, offset, limit int, filter string) ([]*models.UgoDobLice, int, error)
	InsertUgoDobLice(ctx context.Context, m *models.UgoDobLice) (*models.UgoDobLice, error)
	UpdateUgoDobLice(ctx context.Context, m *models.UgoDobLice, userID int, token string) (*models.UgoDobLice, error)
	DeleteUgoDobLiceById(ctx context.Context, id int, version int64, userID int, token string) error

	GetUgoEvidById(ctx context.Context, id int) (*models.UgoEvid, error)
	GetUgoEvidPaged(ctx context.Context, orgID, offset, limit int, filter string) ([]*models.UgoEvid, int, error)
	UpdateUgoEvid(ctx context.Context, m *models.UgoEvid) (*models.UgoEvid, error)
	DeleteUgoEvidById(ctx context.Context, id int) error
}
