import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function AppBanner() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login', { replace: true });
    };

    return (
        <div className="Banner">
            <Link to="/" className="banner-title">Maintenance Tracker </Link>
            {user && (
                <Link to={`/users/${user.id}`} className="banner-user">
                    {user.name || user.email}
                </Link>
            )}
            <button type="button" onClick={handleLogout} className="logout-button">
                Logout
            </button>
        </div>
    );
}

export default AppBanner;
