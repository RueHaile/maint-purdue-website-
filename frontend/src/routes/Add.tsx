import { useState, useEffect, type ButtonHTMLAttributes, type MouseEventHandler } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import AppBanner from '../components/AppBanner';
import apiClient from '../api/client';

interface Lab {
    id: string;
    name: string;
}

interface ApiData {
    labs: Lab[];
}

interface DataField { key: string; value: string }
interface EquipmentDraft { name: string; dataFields: DataField[] }

function Add() {
    const [labs, setLabs] = useState<Lab[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const { labId } = useParams<{ labId: string }>();
    const [selectedValue, setSelectedValue] = useState<string>('');
    const [selectedLabId, setSelectedLabId] = useState<string>('');
    const [dataFieldCount, setDataFieldCount] = useState<number>(0);
    const [reccomendedKeys, setReccomendedKeys] = useState<string[]>([]);
    const [labDataFields, setLabDataFields] = useState<DataField[]>([]);
    const [equipmentList, setEquipmentList] = useState<EquipmentDraft[]>([]);

    const loadLabs = async () => {
        try {
            const response = await axios.get<ApiData>("http://localhost:3000/api");
            setLabs(response.data.labs || []);
            setError(null);
        } catch (err) {
            console.error(err);
            setError("Failed to load dashboard data.");
        }
    };

    useEffect(() => {
        (async () => {
            setLoading(true);
            await loadLabs();
            setLoading(false);
        })();
        document.title = 'Dashboard';
    }, []);



    // Used to select what item you are adding to the db
    const handleSelectChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedValue(event.target.value);
        if (event.target.value.localeCompare("lab") === 0) {
            setDataFieldCount(3)
            setReccomendedKeys(["Description", "Campus", "Building"])
        }
        if (event.target.value.localeCompare("equipment") === 0) {
            setDataFieldCount(1)
            setReccomendedKeys(["Description"])
        }
    };

    // Used to select what lab equipment is added to
    const handleSelectLabChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedLabId(event.target.value);
    };

    const addDataField = () => {
        setDataFieldCount(dataFieldCount + 1)
    };

    const removeDataField = () => {
        if (dataFieldCount > 0) {
            setDataFieldCount(dataFieldCount - 1)
        }
    };

    // Lab's own data fields
    const addLabDataField = () => setLabDataFields([...labDataFields, { key: '', value: '' }]);

    const removeLabDataField = (i: number) =>
        setLabDataFields(labDataFields.filter((_, idx) => idx !== i));

    const updateLabDataField = (i: number, field: 'key' | 'value', value: string) =>
        setLabDataFields(labDataFields.map((df, idx) => idx === i ? { ...df, [field]: value } : df));

    // Equipment items nested inside the lab being created, each with its own data fields
    const addEquipmentDraft = () =>
        setEquipmentList([...equipmentList, { name: '', dataFields: [] }]);

    const removeEquipmentDraft = (i: number) =>
        setEquipmentList(equipmentList.filter((_, idx) => idx !== i));

    const updateEquipmentName = (i: number, name: string) =>
        setEquipmentList(equipmentList.map((eq, idx) => idx === i ? { ...eq, name } : eq));

    const addEquipmentDataField = (i: number) =>
        setEquipmentList(equipmentList.map((eq, idx) =>
            idx === i ? { ...eq, dataFields: [...eq.dataFields, { key: '', value: '' }] } : eq
        ));

    const removeEquipmentDataField = (i: number, fi: number) =>
        setEquipmentList(equipmentList.map((eq, idx) =>
            idx === i ? { ...eq, dataFields: eq.dataFields.filter((_, dfi) => dfi !== fi) } : eq
        ));

    const updateEquipmentDataField = (i: number, fi: number, field: 'key' | 'value', value: string) =>
        setEquipmentList(equipmentList.map((eq, idx) =>
            idx === i
                ? { ...eq, dataFields: eq.dataFields.map((df, dfi) => dfi === fi ? { ...df, [field]: value } : df) }
                : eq
        ));

    const toDataObject = (fields: DataField[]) =>
        Object.fromEntries(fields.map(f => [f.key.trim(), f.value.trim()]));

    const handleAddLabSubmit = () => {

        const lnameInput = document.getElementById(`lname`) as HTMLInputElement;
        const labName = lnameInput.value.trim();

        if (!labName) {
            toast.error('Lab Name is required');
            return;
        }

        const payload = {
            labName: labName,
            userDefinedDataFields: toDataObject(labDataFields),
            equipment: equipmentList.map(eq => ({
                name: eq.name.trim(),
                userDefinedDataFields: toDataObject(eq.dataFields),
            })),
        };
        console.log(payload);
        toast.promise(
            apiClient.post("/addLab", payload),
            {
                loading: 'Creating lab...',
                success: 'Successfully Created Lab',
                error: (err) => err?.response?.data?.message ?? 'Failed to create lab',
            }
        ).then(() => {
            lnameInput.value = '';
            setLabDataFields([]);
            setEquipmentList([]);
            loadLabs();
        }).catch(() => { });
    };

    const handleAddEquipmentSubmit = () => {

        const enameInput = document.getElementById(`ename`) as HTMLInputElement;
        const equipmentName = enameInput.value.trim();

        if (!equipmentName) {
            toast.error('Equipment Name is required');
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

        const payload = { equipmentName: equipmentName, labId: selectedLabId, userDefinedDataFields: dataFields };
        console.log(payload);
        toast.promise(
            apiClient.post("/addEquipment", payload),
            {
                loading: 'Creating equipment...',
                success: 'Successfully Created Equipment',
                error: (err) => err?.response?.data?.message ?? 'Failed to create equipment',
            }
        ).then(() => {
            enameInput.value = '';
            dataFieldInputs.forEach(input => input.value = '');
            loadLabs();
        }).catch(() => { });
    };

    if (loading) return <div className="loading">Loading...</div>;
    if (error) return <div className="error-msg">{error}</div>;

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div className="dashboard-body">
                <div className="sidebar-left">
                    <table>
                        <thead>
                            <tr>
                                <th>
                                    <Link to="/add"> Add </Link>
                                </th>
                            </tr>
                        </thead>
                    </table>
                    <table>
                        <thead>
                            <tr>
                                <th>
                                    Labs
                                    {labId && (
                                        <Link to="/" style={{ marginLeft: '10px', fontSize: '0.8rem', fontWeight: 'normal' }}>
                                            (View All)
                                        </Link>
                                    )}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {labs.map((lab) => (
                                <tr key={lab.id} className={lab.id === labId ? 'selected-lab-row' : ''}>
                                    <td>
                                        <Link to={`/labs/${lab.id}`}>{lab.name}</Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <table>
                        <thead>
                            <tr>
                                <th>
                                    <Link to="/users">Users</Link>
                                </th>
                            </tr>
                            <tr>
                                <th>
                                    <Link to="/applications">Applications</Link>
                                </th>
                            </tr>
                        </thead>
                    </table>
                </div>

                <div className="add">
                    <label htmlFor="item">Choose item type to be added:</label>

                    <select name="item" id="item" value={selectedValue} onChange={handleSelectChange}>
                        <option value="" disabled>Select item type</option>
                        <option value="lab">Lab</option>
                        <option value="equipment">Equipment</option>
                    </select>
                    <br></br><br></br>
                    <div>
                        {selectedValue.localeCompare("lab") === 0 ? (
                            <>
                                <form>
                                    <label> Lab Name <span className="required-asterisk">* {" "}</span></label>
                                    <input type="text" id="lname"></input>
                                    <br></br><br></br>
                                    <label>Data Field(s)</label>
                                    <br></br>
                                    <button type="button" onClick={addLabDataField}>
                                        Add Data Field
                                    </button>
                                    <br></br>
                                    {labDataFields.map((df, i) => (
                                        <div key={i}>
                                            <input type="text" placeholder="key" value={df.key}
                                                onChange={e => updateLabDataField(i, 'key', e.target.value)}></input>
                                            <input type="text" placeholder="value" value={df.value}
                                                onChange={e => updateLabDataField(i, 'value', e.target.value)}></input>
                                            <button type="button" onClick={() => removeLabDataField(i)}>Remove</button>
                                        </div>
                                    ))}

                                    <br></br>
                                    <label>Equipment for this Lab</label>
                                    <br></br>
                                    <button type="button" onClick={addEquipmentDraft}>
                                        Add Equipment
                                    </button>
                                    {equipmentList.map((eq, i) => (
                                        <div key={i} style={{ border: '1px solid gray', margin: '8px 0', padding: '8px' }}>
                                            <label> Equipment Name </label>
                                            <input type="text" placeholder="Equipment name" value={eq.name}
                                                onChange={e => updateEquipmentName(i, e.target.value)}></input>
                                            <button type="button" onClick={() => removeEquipmentDraft(i)}>Remove Equipment</button>
                                            <br></br>
                                            <button type="button" onClick={() => addEquipmentDataField(i)}>
                                                Add Data Field
                                            </button>
                                            {eq.dataFields.map((df, fi) => (
                                                <div key={fi}>
                                                    <input type="text" placeholder="key" value={df.key}
                                                        onChange={e => updateEquipmentDataField(i, fi, 'key', e.target.value)}></input>
                                                    <input type="text" placeholder="value" value={df.value}
                                                        onChange={e => updateEquipmentDataField(i, fi, 'value', e.target.value)}></input>
                                                    <button type="button" onClick={() => removeEquipmentDataField(i, fi)}>Remove</button>
                                                </div>
                                            ))}
                                        </div>
                                    ))}

                                    <br></br>
                                    <button type="button" onClick={handleAddLabSubmit}> Add Lab </button>
                                </form>
                            </>
                        ) : selectedValue.localeCompare("equipment") === 0 && (
                            <>
                                <form>
                                    <label> Select a Lab: </label>

                                    <select name="lab" id="lab" value={selectedLabId} onChange={handleSelectLabChange}>
                                        <option value="" disabled>Invalid Option</option>
                                        {labs.map((lab) => (
                                            <option value={lab.id}> {lab.name} </option>
                                        ))}
                                    </select>

                                    <br></br>


                                    {/* only allows user to add equipment if lab is selected */}
                                    {selectedLabId.localeCompare("") !== 0 &&

                                        <><label> Equipment Name <span className="required-asterisk">* {" "}</span></label><input type="text" id="ename"></input><br></br><br></br><label>Data Field(s)</label><br></br><button type="button" onClick={addDataField}>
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

                                            <button type="button" onClick={handleAddEquipmentSubmit}> Add Equipment </button>

                                        </>
                                    }

                                </form>

                            </>

                        )
                        }
                    </div>
                    <div>
                        <Toaster position='bottom-center' />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Add;