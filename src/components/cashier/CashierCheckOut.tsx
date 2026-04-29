
interface CashierCheckOutProps {
    onClose: () => void;
    total: number;
}
function CashierCheckOut({ onClose, total }: CashierCheckOutProps) {
  return (
    <>
      {/* <!-- Checkout Modal --> */}
      <div className="modal show">
        <div className="modal-content" style={{marginLeft: "20px"}}>
          <h2>
            <i className="fas fa-cash-register"></i> បញ្ចប់ការទិញ
          </h2>

          <form id="checkoutForm">
             <div className="form-group">
              <label>ប្រភេទសាច់ប្រាក់</label>
              <select id="paymentMethod" required>
                <option value="KHR">លុយខ្មែរ</option>
                <option value="USD">លុយដុល្លា</option>
              </select>
            </div>
            <div className="form-group">
              <label>លុយអតិថិជន</label>
              <input type="number" id="customerName" required />
            </div>

            <div className="form-group">
              <label>លុយអាប់</label>
              <input type="number" disabled required />
            </div>

            <div className="form-group">
              <label>វិធីបង់ប្រាក់</label>
              <select id="paymentMethod" required>
                <option value="cash">សាច់ប្រាក់</option>
                <option value="card">កាត</option>
                <option value="bank_transfer">ផ្ទេរប្រាក់</option>
                <option value="mobile_payment">គណនីទូរស័ព្ទ</option>
              </select>
            </div>

            <div className="summary-row total" style={{ margin: "20px 0" }}>
              <span>សរុប:</span>
              <span id="modalTotal">${total.toFixed(2)}</span>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn-cancel" onClick={onClose}>
                <i className="fas fa-times"></i> បោះបង់
              </button>
              <button type="submit" className="btn-confirm">
                <i className="fas fa-check"></i> បញ្ចប់
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

export default CashierCheckOut;
