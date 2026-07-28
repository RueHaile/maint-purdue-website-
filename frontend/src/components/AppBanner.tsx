import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import logo from '../assets/BechtelLogo.png'

function AppBanner() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login', { replace: true });
    };

    return (
        <div className="Banner">
            <Link to="/" className="banner-title"> <img height={35} src={logo} /> BIDC Equipment Tracking </Link>
            {user && (
                <Link to={`/users/${user.id}`} className="banner-user">
                    {user.email}
                </Link>
            )}
            <button type="button" onClick={handleLogout} className="logout-button">
                Logout
            </button>
        </div>
    );
}

export default AppBanner;