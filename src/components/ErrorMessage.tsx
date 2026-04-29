interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

const ErrorMessage = ({ message, onRetry }: ErrorMessageProps) => (
  <div className="error-container">
    <p>{message}</p>
    {onRetry && <button onClick={onRetry}>ព្យាយាមម្តងទៀត</button>}
  </div>
);
export default ErrorMessage;