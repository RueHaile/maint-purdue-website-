import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import AppBanner from '../components/AppBanner';
import BackNav from '../components/BackNav';
import AddConfigForm from '../components/AddConfigForm';
import { STATUS_LABELS, STATUS_BADGE_COLORS, type OperationStatus } from '../types/equipment';
import {
    pageShell, pageBody, card, badge, tableWrap, table, thead, thCls, tbodyDivide, tdCls, h2,
} from '../styles/ui';

interface LabDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
}

interface MaintenanceLog {
    id: string;
    title: string;
    createdAt: string;
}

interface Configuration {
    id: string;
    name: string;
}

interface EquipmentDetails {
    id: string;
    equipmentName: string;
    userDefinedDataFields: JSON;
    operationStatus: OperationStatus;
    createdAt: string;
    labId: string;
    lab: LabDetails;
    logs?: MaintenanceLog[];
    configs?: Configuration[];
}

function AddConfig() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>(null);
    const [loading, setLoading] = useState(true);

    const loadEquipment = () => {
        if (!equipmentId) return Promise.resolve();
        // sends a get request to backend for api
        return axios.get<EquipmentDetails>(`http://localhost:3000/api/addConfig/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                document.title = `${res.data.equipmentName || 'Equipment'} - Details`;
            })
            .catch(err => console.error(err));
    };

    useEffect(() => {
        loadEquipment().finally(() => setLoading(false));
    }, [equipmentId]);


    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading details...</div>;
    if (!eq) return <div className="flex-1 flex items-center justify-center text-red-600">Equipment not found.</div>;

    const equipmentDetails = [
        { label: 'Equipment ID', value: eq.id },
        { label: 'System Registration', value: new Date(eq.createdAt).toLocaleString() }
    ];

    const labDetails = [
        { label: 'Lab Facility Name', value: eq.lab?.name || 'Loading facility metadata...' },
        { label: 'Associated Lab ID', value: eq.labId }
    ];

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className={pageBody}>
                <BackNav links={[
                    { to: `/labs/${eq.labId}`, label: '← Back to Lab' },
                    { to: '/', label: '← All Labs' },
                ]} />

                <div className="flex-1 flex flex-col gap-6 min-w-0">
                    <div className={`${card} flex items-center flex-wrap gap-3`}>
                        <h2 className={h2}>{eq.equipmentName || 'Unnamed Equipment'}</h2>
                        <span className={badge(STATUS_BADGE_COLORS[eq.operationStatus])}>
                            {STATUS_LABELS[eq.operationStatus]}
                        </span>
                    </div>

                    <div className="flex flex-col md:flex-row gap-4">
                        <div className={`${card} flex-1 min-w-0 ${tableWrap}`}>
                            <table className={table}>
                                <thead className={thead}>
                                    <tr>
                                        <th colSpan={2} className={thCls}>Equipment Details</th>
                                    </tr>
                                </thead>
                                <tbody className={tbodyDivide}>
                                    {equipmentDetails.map((row, idx) => (
                                        <tr key={`eq-${idx}`}>
                                            <td className={`${tdCls} w-40 text-gray-500`}>{row.label}</td>
                                            <td className={tdCls}>{row.value}</td>
                                        </tr>
                                    ))}

                                    {/* Object.entries(...) allows for .map to be used on userDefinedDataFields */}
                                    {Object.entries(eq.userDefinedDataFields).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className={`${tdCls} w-40 text-gray-500`}>{key}</td>
                                            <td className={tdCls}>{value}</td>
                                        </tr>
                                    ))}

                                </tbody>
                            </table>
                        </div>

                        <div className={`${card} flex-1 min-w-0 ${tableWrap}`}>
                            <table className={table}>
                                <thead className={thead}>
                                    <tr>
                                        <th colSpan={2} className={thCls}>Lab Details</th>
                                    </tr>
                                </thead>
                                <tbody className={tbodyDivide}>
                                    {labDetails.map((row, idx) => (
                                        <tr key={`lab-${idx}`}>
                                            <td className={`${tdCls} w-40 text-gray-500`}>{row.label}</td>
                                            <td className={tdCls}>{row.value}</td>
                                        </tr>
                                    ))}
                                    {/* Object.entries(...) allows for .map to be used on userDefinedDataFields */}
                                    {Object.entries(eq.userDefinedDataFields).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className={`${tdCls} w-40 text-gray-500`}>{key}</td>
                                            <td className={tdCls}>{value}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className={`${card} ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th colSpan={2} className={thCls}>Maintenance Configurations</th>
                                </tr>
                                <tr>
                                    <th className={thCls}>Maintenance Task</th>
                                    <th className={thCls}>Actions</th>
                                </tr>

                            </thead>
                            <tbody className={tbodyDivide}>
                                {!eq.configs || eq.configs.length === 0 ? (
                                    <tr>
                                        <td colSpan={2} className={tdCls}>No configurations have been made</td>
                                    </tr>
                                ) : (
                                    eq.configs?.map((config) => (
                                        <tr key={config.id}>
                                            <td className={tdCls} colSpan={2}>{config.name}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>

                        </table>
                    </div>

                    <div className={`${card} ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th className={thCls}>Maintenance Logs</th>
                                    <th className={thCls}><Link to={`/addMaintenanceLog/${eq.id}`} className="text-indigo-600 hover:text-indigo-700 normal-case">Add Maintenance Log</Link></th>
                                </tr>
                            </thead>
                            <tbody className={tbodyDivide}>
                                {!eq.logs || eq.logs.length === 0 ? (
                                    <tr>
                                        <td colSpan={2} className={`${tdCls} italic text-gray-400`}>
                                            No maintenance logs recorded for this equipment.
                                        </td>
                                    </tr>
                                ) : (
                                    eq.logs?.map((log) => (
                                        <tr key={log.id}>
                                            <td className={`${tdCls} w-40 text-gray-500`}>
                                                {new Date(log.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className={tdCls}>{log.title}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className={`${card} w-full md:w-96 flex-shrink-0 h-fit flex flex-col gap-4`}>
                    <Link to={`/equipment/${eq.id}`} className="text-sm text-indigo-600 hover:text-indigo-700">Minimize ➡</Link>
                    <AddConfigForm equipmentId={eq.id} onSuccess={loadEquipment} />
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default AddConfig;
