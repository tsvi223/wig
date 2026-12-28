import { useApp } from "../../store/AppStore";
import { CustomerFormModal } from "./CustomerFormModal";
import { PaymentModal } from "./PaymentModal";
import { OrderFormModal } from "./OrderFormModal";
import { AppointmentModal } from "./AppointmentModal";
import { WigFormModal } from "./WigFormModal";
import { GiftCardFormModal } from "./GiftCardFormModal";
import { RedeemCardModal, TopUpModal } from "./CardActionModals";
import { SavedCardModal } from "./SavedCardModal";
import { TeamModal } from "./TeamModal";

export function ModalHost() {
  const { modal, closeModal, state } = useApp();
  if (!modal) return null;

  const key = JSON.stringify(modal);

  switch (modal.type) {
    case "customer-form":
      return <CustomerFormModal key={key} customerId={modal.customerId} onClose={closeModal} />;
    case "payment":
      return (
        <PaymentModal
          key={key}
          customerId={modal.customerId}
          orderId={modal.orderId}
          cardId={modal.cardId}
          onClose={closeModal}
        />
      );
    case "order":
      return (
        <OrderFormModal
          key={key}
          orderId={modal.orderId}
          customerId={modal.customerId}
          wigId={modal.wigId}
          onClose={closeModal}
        />
      );
    case "appointment":
      return (
        <AppointmentModal
          key={key}
          appointmentId={modal.appointmentId}
          customerId={modal.customerId}
          date={modal.date}
          time={modal.time}
          onClose={closeModal}
        />
      );
    case "wig":
      return (
        <WigFormModal key={key} wigId={modal.wigId} customerId={modal.customerId} onClose={closeModal} />
      );
    case "gift-card":
      return <GiftCardFormModal key={key} cardId={modal.cardId} onClose={closeModal} />;
    case "redeem-card":
      return <RedeemCardModal key={key} cardId={modal.cardId} onClose={closeModal} />;
    case "topup-card":
      return <TopUpModal key={key} cardId={modal.cardId} onClose={closeModal} />;
    case "saved-card":
      return <SavedCardModal key={key} customerId={modal.customerId} onClose={closeModal} />;
    case "charge-card": {
      const card = state.savedCards.find((c) => c.id === modal.cardId);
      if (!card) return null;
      return (
        <PaymentModal
          key={key}
          customerId={card.customerId}
          cardId={card.id}
          onClose={closeModal}
        />
      );
    }
    case "team":
      return <TeamModal key={key} onClose={closeModal} />;
    default:
      return null;
  }
}
