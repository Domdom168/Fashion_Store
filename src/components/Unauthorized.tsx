import { Link } from 'react-router-dom';

const Unauthorized = () => {
  return (
    <div className="unauthorized-container">
      <div className="unauthorized-content">
        <i className="fas fa-ban" style={{ fontSize: '64px', color: '#dc3545' }}></i>
        <h1>403 – Unauthorized</h1>
        <p>You do not have permission to view this page.</p>
        <p>Please contact your administrator if you believe this is an error.</p>
        <Link to="/" className="btn-home">Go to Dashboard</Link>
      </div>
    </div>
  );
};

export default Unauthorized;