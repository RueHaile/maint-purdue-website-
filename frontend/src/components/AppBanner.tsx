import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function AppBanner() {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login', { replace: true });
    };

    return (
        <div className="Banner">
            <Link to="/" className="banner-title">Maintenance Tracker 3000</Link>
            <button type="button" onClick={handleLogout} className="logout-button">
                Logout
            </button>
        </div>
    );
}

export default AppBanner;
