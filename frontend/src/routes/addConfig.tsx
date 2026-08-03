import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import AppBanner from '../components/AppBanner';
import apiClient from '../api/client';
import { STATUS_LABELS, type OperationStatus } from '../types/equipment';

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
    const [dataFieldCount, setDataFieldCount] = useState<number>(1);
    const [reccomendedKeys, setReccomendedKeys] = useState<string[]>(["Description"]);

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


    if (loading) return <div className="loading">Loading details...</div>;
    if (!eq) return <div className="error-msg">Equipment not found.</div>;

    const equipmentDetails = [
        { label: 'Equipment ID', value: eq.id },
        { label: 'System Registration', value: new Date(eq.createdAt).toLocaleString() }
    ];

    const labDetails = [
        { label: 'Lab Facility Name', value: eq.lab?.name || 'Loading facility metadata...' },
        { label: 'Associated Lab ID', value: eq.labId }
    ];

    const addDataField = () => {
        setDataFieldCount(dataFieldCount + 1)
    };

    const removeDataField = () => {
        if (dataFieldCount > 0) {
            setDataFieldCount(dataFieldCount - 1)
        }
    };

    const handleSubmit = () => {

        const cnameInput = document.getElementById(`cname`) as HTMLInputElement;
        const configName = cnameInput.value.trim();

        const startDateInput = document.getElementById(`startDate`) as HTMLInputElement;
        const intervalValueInput = document.getElementById(`intervalValue`) as HTMLInputElement;
        const intervalUnitInput = document.getElementById(`intervalUnit`) as HTMLSelectElement;

        if (!configName) {
            toast.error('Config Name is required');
            return;
        }

        // A recurring schedule is optional, but if any of the three fields are
        // filled in, require all three so we don't end up half-configured.
        const scheduleFieldsFilled = [startDateInput.value, intervalValueInput.value].filter(Boolean).length;
        if (scheduleFieldsFilled > 0 && scheduleFieldsFilled < 2) {
            toast.error('Start Date and Interval must be set together');
            return;
        }

        const dataFields: Record<string, string> = {};
        const dataFieldInputs: HTMLInputElement[] = [];
        for (let i = 0; i < dataFieldCount; i++) {
            const key = document.getElementById(`key${i}`) as HTMLInputElement;
            const dataField = document.getElementById(`dataField${i}`) as HTMLInputElement;

            if (key && dataField) {
                const trimmedKey = key.value.trim();
                const trimmedDataField = dataField.value.trim();

                dataFields[trimmedKey] = trimmedDataField;
                dataFieldInputs.push(key, dataField);
            }
        }

        const payload = {
            configName: configName,
            equipmentId: equipmentId,
            userDefinedDataFields: dataFields,
            startDate: startDateInput.value || undefined,
            intervalValue: intervalValueInput.value || undefined,
            intervalUnit: intervalValueInput.value ? intervalUnitInput.value : undefined,
        };
        console.log(payload);
        toast.promise(
            apiClient.post("/addConfig/", payload),
            {
                loading: 'Creating config...',
                success: 'Successfully Created Config',
                error: (err) => err?.response?.data?.message ?? 'Failed to create config',
            }
        ).then(() => {
            cnameInput.value = '';
            startDateInput.value = '';
            intervalValueInput.value = '';
            dataFieldInputs.forEach(input => input.value = '');
            loadEquipment();
        }).catch(() => { });
    };

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div className="dashboard-body">
                <div className="sidebar-left">
                    <table>
                        <thead>
                            <tr>
                                <th>Navigation</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>
                                    <Link to={`/labs/${eq.labId}`}>← Back to Lab</Link>
                                </td>
                            </tr>
                            <tr>
                                <td>
                                    <Link to="/">← All Labs</Link>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div className="equipment">
                    <div className="equipment-header">
                        <h2>{eq.equipmentName || 'Unnamed Equipment'}</h2>
                        <p>&nbsp;&nbsp;&nbsp;&nbsp;</p>
                        <span className={`status-badge ${eq.operationStatus.toLowerCase()}`}>
                            {STATUS_LABELS[eq.operationStatus]}
                        </span>
                    </div>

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

                                    {/* Object.entries(...) allows for .map to be used on userDefinedDataFields */}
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
                                    {/* Object.entries(...) allows for .map to be used on userDefinedDataFields */}
                                    {Object.entries(eq.userDefinedDataFields).map(([key, value]) => (
                                        <tr key={key}>
                                            <td className="label-col">{key}</td>
                                            <td>{value}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <div className="config-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Maintenance Configurations</th>
                                    <th><Link to={`/addConfig/${eq.id}`}>Add Configuration</Link></th>
                                </tr>
                                <tr>
                                    <th>Maintenance Task</th>
                                    <th> Actions </th>
                                </tr>

                            </thead>
                            <tbody>
                                {!eq.configs || eq.configs.length === 0 ? (
                                    <tr>
                                        <th>No configurations have been made</th>
                                    </tr>
                                ) : (
                                    eq.configs?.map((config) => (
                                        <tr>
                                            <td>{config.name}</td>
                                            {/* <td>{new Date(config.scheduledTask).toLocaleString().substring(0, 9)}</td> */}

                                        </tr>
                                    ))
                                )}
                            </tbody>

                        </table>
                    </div>

                    <div className="logs-container">
                        <table className="full-width-table">
                            <thead>
                                <tr>
                                    <th>Maintenance Logs</th>
                                    <th><Link to={`/addMaintenanceLog/${eq.id}`}>Add Maintenance Log</Link></th>
                                </tr>
                            </thead>
                            <tbody>
                                {!eq.logs || eq.logs.length === 0 ? (
                                    <tr>
                                        <td colSpan={2} className="no-logs">
                                            No maintenance logs recorded for this equipment.
                                        </td>
                                    </tr>
                                ) : (
                                    eq.logs?.map((log) => (
                                        <tr key={log.id}>
                                            <td className="label-col">
                                                {new Date(log.createdAt).toLocaleDateString()}
                                            </td>
                                            <td>{log.title}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="addConfig" >
                    <>
                        <p><Link to={`/equipment/${eq.id}`}>Minimize ➡</Link></p>
                        <form>
                            <br></br>
                            <>
                                <label> Config Name: </label>
                                <input type="text" id="cname"></input>
                                <br></br><br></br>
                                <label> Start Date: (optional — set together with an interval to put this config on a recurring schedule) </label>
                                <input type="date" id="startDate"></input>
                                <br></br><br></br>
                                <label> Recurs Every: </label>
                                <input type="number" id="intervalValue" min={1} placeholder="e.g. 30"></input>
                                <select id="intervalUnit" defaultValue="DAYS">
                                    <option value="HOURS">Hours</option>
                                    <option value="DAYS">Days</option>
                                    <option value="WEEKS">Weeks</option>
                                    <option value="MONTHS">Months</option>
                                </select>
                                <br></br><br></br>
                                <label>Data Field(s):</label>
                                <br></br>
                                <button type="button" onClick={addDataField}>
                                    Add Data Field
                                </button><button type="button" onClick={removeDataField}>
                                    Remove Data Field
                                </button><br></br>
                                {Array.from({ length: dataFieldCount }).map((_, i) => (
                                    <>
                                        <input type="text" id={`key${i}`} placeholder="key" defaultValue={reccomendedKeys[i]}></input>
                                        <input type="text" id={`dataField${i}`} placeholder="value"></input>
                                        <br></br>
                                    </>
                                ))}

                                <button type="button" onClick={handleSubmit}> Add Configuration </button>

                            </>
                        </form>
                    </>
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default AddConfig;