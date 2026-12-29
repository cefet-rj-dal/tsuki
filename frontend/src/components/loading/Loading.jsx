import sakura from "../../images/sakura-icon.png";
import "./Loading.css";
export default function Loading({ message = 'Carregando…', children }) {
    return (
        <div className="loading-container" role="status" aria-live="polite">
            <img src={sakura} alt="" className="loading-icon" />
            <p>{message}</p>
            {children}
        </div>
    );
}
