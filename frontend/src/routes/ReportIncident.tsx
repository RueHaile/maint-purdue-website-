import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import { useAuth } from '../context/authContext';
import AppBanner from '../components/AppBanner';
import ReportIncidentForm from '../components/ReportIncidentForm';
import type { OperationStatus } from '../types/equipment';

interface LabDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
}

interface EquipmentDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
    operationStatus: OperationStatus;
    createdAt: string;
    labId: string;
    lab?: LabDetails;
}

function ReportIncidentPage() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>();
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    useEffect(() => {
        if (!equipmentId) return;
        axios.get<EquipmentDetails>(`http://localhost:3000/api/addMaintenanceLog/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                document.title = `${res.data.name || 'Incident Report'} - Details`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="loading">Loading details...</div>;
    if (!eq || !equipmentId) return <div className="error-msg">Equipment not found.</div>;

    const equipmentDetails = [
        { label: 'Equipment ID', value: eq.id },
        { label: 'System Registration', value: new Date(eq.createdAt).toLocaleString() },
    ];

    const labDetails = [
        { label: 'Lab Facility Name', value: eq.lab?.name || 'Loading facility metadata...' },
        { label: 'Associated Lab ID', value: eq.labId },
    ];

    return (
        <div className="dashboard-container">
            {user && user.role !== 'STUDENT' &&
                <AppBanner></AppBanner>}

            <div>
                <div className="addLog">
                    <label>{eq.name} Incident Report</label>

                    <div className="details-grid-container">
                        <div className="details-card">
                            <table>
                                <thead>
                                    <tr>
                                        <th colSpan={2}>Equipment Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {equipmentDetails.map((row, idx) => (
                                        <tr key={`eq-${idx}`}>
                                            <td className="label-col">{row.label}</td>
                                            <td>{row.value}</td>
                                        </tr>
                                    ))}
                                    {Object.entries(eq.userDefinedDataFields).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className="label-col">{key}</td>
                                            <td>{value}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="details-card">
                            <table>
                                <thead>
                                    <tr>
                                        <th colSpan={2}>Lab Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {labDetails.map((row, idx) => (
                                        <tr key={`lab-${idx}`}>
                                            <td className="label-col">{row.label}</td>
                                            <td>{row.value}</td>
                                        </tr>
                                    ))}
                                    {Object.entries(eq.lab?.userDefinedDataFields || {}).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className="label-col">{key}</td>
                                            <td>{value}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <ReportIncidentForm equipmentId={equipmentId} />
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default ReportIncidentPage;
