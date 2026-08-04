import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import AppBanner from '../components/AppBanner';
import apiClient from '../api/client';
import TemplateEditor, { type FormType } from '../components/TemplateEditor';

interface EquipmentOption {
    id: string;
    name: string;
}

interface Lab {
    id: string;
    name: string;
    equipment?: EquipmentOption[];
}

interface ApiData {
    labs: Lab[];
}

type RecordType = 'task' | 'log' | 'incident';

type IntervalUnit = 'HOURS' | 'DAYS' | 'WEEKS' | 'MONTHS';

interface DataField { key: string; value: string }
interface ConfigDraft {
    name: string;
    startDate: string;
    intervalValue: string;
    intervalUnit: IntervalUnit;
    dataFields: DataField[];
}
interface EquipmentDraft { name: string; dataFields: DataField[]; configDrafts: ConfigDraft[] }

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
    const [configDrafts, setConfigDrafts] = useState<ConfigDraft[]>([]);

    // "Records" tab — pick Lab + Equipment + which form, then edit that
    // equipment's custom field template for it. This tab only ever defines
    // templates; the actual Task/Log/Incident forms are filled out from the
    // Equipment page, which renders the schema fields plus whatever template
    // fields (if any) are defined here for that specific machine.
    const [recordLabId, setRecordLabId] = useState<string>('');
    const [recordEquipmentId, setRecordEquipmentId] = useState<string>('');
    const [recordType, setRecordType] = useState<RecordType>('task');
    const recordEquipmentOptions = labs.find(l => l.id === recordLabId)?.equipment || [];
    const RECORD_TYPE_TO_FORM_TYPE: Record<RecordType, FormType> = { task: 'TASK', log: 'LOG', incident: 'INCIDENT' };

    const handleRecordLabChange = (id: string) => {
        setRecordLabId(id);
        setRecordEquipmentId('');
    };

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
    const handleSelectType = (value: string) => {
        setSelectedValue(value);
        if (value === "lab") {
            setDataFieldCount(3)
            setReccomendedKeys(["Description", "Campus", "Building"])
        }
        if (value === "equipment") {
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
        setEquipmentList([...equipmentList, { name: '', dataFields: [], configDrafts: [] }]);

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

    // Maintenance configurations nested inside an equipment draft nested inside the lab being created
    const addEquipmentConfigDraft = (i: number) =>
        setEquipmentList(equipmentList.map((eq, idx) =>
            idx === i
                ? { ...eq, configDrafts: [...eq.configDrafts, { name: '', startDate: '', intervalValue: '', intervalUnit: 'DAYS', dataFields: [] }] }
                : eq
        ));

    const removeEquipmentConfigDraft = (i: number, ci: number) =>
        setEquipmentList(equipmentList.map((eq, idx) =>
            idx === i ? { ...eq, configDrafts: eq.configDrafts.filter((_, cidx) => cidx !== ci) } : eq
        ));

    const updateEquipmentConfigDraft = (i: number, ci: number, field: 'name' | 'startDate' | 'intervalValue' | 'intervalUnit', value: string) =>
        setEquipmentList(equipmentList.map((eq, idx) =>
            idx === i
                ? { ...eq, configDrafts: eq.configDrafts.map((c, cidx) => cidx === ci ? { ...c, [field]: value } : c) }
                : eq
        ));

    const addEquipmentConfigDraftDataField = (i: number, ci: number) =>
        setEquipmentList(equipmentList.map((eq, idx) =>
            idx === i
                ? { ...eq, configDrafts: eq.configDrafts.map((c, cidx) => cidx === ci ? { ...c, dataFields: [...c.dataFields, { key: '', value: '' }] } : c) }
                : eq
        ));

    const removeEquipmentConfigDraftDataField = (i: number, ci: number, fi: number) =>
        setEquipmentList(equipmentList.map((eq, idx) =>
            idx === i
                ? { ...eq, configDrafts: eq.configDrafts.map((c, cidx) => cidx === ci ? { ...c, dataFields: c.dataFields.filter((_, dfi) => dfi !== fi) } : c) }
                : eq
        ));

    const updateEquipmentConfigDraftDataField = (i: number, ci: number, fi: number, field: 'key' | 'value', value: string) =>
        setEquipmentList(equipmentList.map((eq, idx) =>
            idx === i
                ? {
                    ...eq, configDrafts: eq.configDrafts.map((c, cidx) =>
                        cidx === ci
                            ? { ...c, dataFields: c.dataFields.map((df, dfi) => dfi === fi ? { ...df, [field]: value } : df) }
                            : c
                    )
                }
                : eq
        ));

    // Maintenance configurations nested inside the equipment being created
    const addConfigDraft = () =>
        setConfigDrafts([...configDrafts, { name: '', startDate: '', intervalValue: '', intervalUnit: 'DAYS', dataFields: [] }]);

    const removeConfigDraft = (i: number) =>
        setConfigDrafts(configDrafts.filter((_, idx) => idx !== i));

    const updateConfigDraft = (i: number, field: 'name' | 'startDate' | 'intervalValue' | 'intervalUnit', value: string) =>
        setConfigDrafts(configDrafts.map((c, idx) => idx === i ? { ...c, [field]: value } : c));

    const addConfigDraftDataField = (i: number) =>
        setConfigDrafts(configDrafts.map((c, idx) =>
            idx === i ? { ...c, dataFields: [...c.dataFields, { key: '', value: '' }] } : c
        ));

    const removeConfigDraftDataField = (i: number, fi: number) =>
        setConfigDrafts(configDrafts.map((c, idx) =>
            idx === i ? { ...c, dataFields: c.dataFields.filter((_, dfi) => dfi !== fi) } : c
        ));

    const updateConfigDraftDataField = (i: number, fi: number, field: 'key' | 'value', value: string) =>
        setConfigDrafts(configDrafts.map((c, idx) =>
            idx === i
                ? { ...c, dataFields: c.dataFields.map((df, dfi) => dfi === fi ? { ...df, [field]: value } : df) }
                : c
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

        const labOwnerInput = document.getElementById(`labOwner`) as HTMLInputElement;
        const labOwnerDiscordWebhookInput = document.getElementById(`labOwnerDiscordWebhookUrl`) as HTMLInputElement;
        const discordGroupWebhookInput = document.getElementById(`discordGroupWebhookUrl`) as HTMLInputElement;
        const labOwner = labOwnerInput.value.trim();
        const labOwnerDiscordWebhookUrl = labOwnerDiscordWebhookInput.value.trim();
        const discordGroupWebhookUrl = discordGroupWebhookInput.value.trim();

        for (const eq of equipmentList) {
            for (const draft of eq.configDrafts) {
                if (!draft.name.trim()) {
                    toast.error(`Each configuration needs a name (equipment "${eq.name || 'Unnamed'}")`);
                    return;
                }
                const scheduleFieldsFilled = [draft.startDate, draft.intervalValue].filter(Boolean).length;
                if (scheduleFieldsFilled > 0 && scheduleFieldsFilled < 2) {
                    toast.error(`Start Date and Interval must be set together for "${draft.name}"`);
                    return;
                }
            }
        }

        const payload = {
            labName: labName,
            labOwner: labOwner || undefined,
            labOwnerDiscordWebhookUrl: labOwnerDiscordWebhookUrl || undefined,
            discordGroupWebhookUrl: discordGroupWebhookUrl || undefined,
            userDefinedDataFields: toDataObject(labDataFields),
            equipment: equipmentList.map(eq => ({
                name: eq.name.trim(),
                userDefinedDataFields: toDataObject(eq.dataFields),
                configs: eq.configDrafts.map(c => ({
                    name: c.name.trim(),
                    userDefinedDataFields: toDataObject(c.dataFields),
                    startDate: c.startDate || undefined,
                    intervalValue: c.intervalValue || undefined,
                    intervalUnit: c.intervalValue ? c.intervalUnit : undefined,
                })),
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
            labOwnerInput.value = '';
            labOwnerDiscordWebhookInput.value = '';
            discordGroupWebhookInput.value = '';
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

        for (const draft of configDrafts) {
            if (!draft.name.trim()) {
                toast.error('Each configuration needs a name');
                return;
            }
            const scheduleFieldsFilled = [draft.startDate, draft.intervalValue].filter(Boolean).length;
            if (scheduleFieldsFilled > 0 && scheduleFieldsFilled < 2) {
                toast.error(`Start Date and Interval must be set together for "${draft.name}"`);
                return;
            }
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
            equipmentName: equipmentName,
            labId: selectedLabId,
            userDefinedDataFields: dataFields,
            configs: configDrafts.map(c => ({
                name: c.name.trim(),
                userDefinedDataFields: toDataObject(c.dataFields),
                startDate: c.startDate || undefined,
                intervalValue: c.intervalValue || undefined,
                intervalUnit: c.intervalValue ? c.intervalUnit : undefined,
            })),
        };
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
            setConfigDrafts([]);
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
                    <div className="add-header">
                        <h2>Add to Inventory</h2>
                        <p className="add-subtitle">Create a new lab, or add equipment (with maintenance configurations) to an existing lab.</p>
                    </div>

                    <div className="item-type-toggle view-toggle">
                        <button
                            type="button"
                            className={selectedValue === 'lab' ? 'active' : ''}
                            aria-pressed={selectedValue === 'lab'}
                            onClick={() => handleSelectType('lab')}
                        >
                            Lab
                        </button>
                        <button
                            type="button"
                            className={selectedValue === 'equipment' ? 'active' : ''}
                            aria-pressed={selectedValue === 'equipment'}
                            onClick={() => handleSelectType('equipment')}
                        >
                            Equipment
                        </button>
                        <button
                            type="button"
                            className={selectedValue === 'records' ? 'active' : ''}
                            aria-pressed={selectedValue === 'records'}
                            onClick={() => handleSelectType('records')}
                        >
                            Records
                        </button>
                    </div>

                    {!selectedValue && (
                        <p className="add-placeholder">Choose what you'd like to add above to get started.</p>
                    )}

                    {selectedValue === 'lab' && (
                        <form className="add-form-card" onSubmit={(e) => e.preventDefault()}>
                            <div className="add-form-section">
                                <div className="form-field">
                                    <label htmlFor="lname">Lab Name <span className="required-asterisk">*</span></label>
                                    <input type="text" id="lname" placeholder="e.g. Robotics Lab" />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="labOwner">Lab Owner</label>
                                    <input type="text" id="labOwner" placeholder="e.g. Jane Smith" />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="labOwnerDiscordWebhookUrl">Lab Owner Discord Webhook</label>
                                    <input type="text" id="labOwnerDiscordWebhookUrl" placeholder="https://discord.com/api/webhooks/..." />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="discordGroupWebhookUrl">Discord Group Webhook</label>
                                    <input type="text" id="discordGroupWebhookUrl" placeholder="https://discord.com/api/webhooks/..." />
                                </div>
                            </div>

                            <div className="add-form-section">
                                <span className="add-form-section-title">Data Field(s)</span>
                                {labDataFields.map((df, i) => (
                                    <div key={i} className="data-field-row">
                                        <input type="text" placeholder="key" value={df.key}
                                            onChange={e => updateLabDataField(i, 'key', e.target.value)} />
                                        <input type="text" placeholder="value" value={df.value}
                                            onChange={e => updateLabDataField(i, 'value', e.target.value)} />
                                        <button type="button" className="add-remove-button" onClick={() => removeLabDataField(i)}>Remove</button>
                                    </div>
                                ))}
                                <button type="button" className="add-secondary-button" onClick={addLabDataField}>
                                    + Add Data Field
                                </button>
                            </div>

                            <div className="add-form-section">
                                <span className="add-form-section-title">Equipment for this Lab</span>
                                {equipmentList.map((eq, i) => (
                                    <div key={i} className="draft-card">
                                        <div className="draft-card-header">
                                            <strong>Equipment {i + 1}</strong>
                                            <button type="button" className="add-remove-button" onClick={() => removeEquipmentDraft(i)}>Remove Equipment</button>
                                        </div>
                                        <div className="form-field">
                                            <label>Equipment Name</label>
                                            <input type="text" placeholder="Equipment name" value={eq.name}
                                                onChange={e => updateEquipmentName(i, e.target.value)} />
                                        </div>
                                        {eq.dataFields.map((df, fi) => (
                                            <div key={fi} className="data-field-row">
                                                <input type="text" placeholder="key" value={df.key}
                                                    onChange={e => updateEquipmentDataField(i, fi, 'key', e.target.value)} />
                                                <input type="text" placeholder="value" value={df.value}
                                                    onChange={e => updateEquipmentDataField(i, fi, 'value', e.target.value)} />
                                                <button type="button" className="add-remove-button" onClick={() => removeEquipmentDataField(i, fi)}>Remove</button>
                                            </div>
                                        ))}
                                        <button type="button" className="add-secondary-button" onClick={() => addEquipmentDataField(i)}>
                                            + Add Data Field
                                        </button>

                                        <div className="add-form-section">
                                            <span className="add-form-section-title">Maintenance Configurations</span>
                                            {eq.configDrafts.map((draft, ci) => (
                                                <div key={ci} className="draft-card">
                                                    <div className="draft-card-header">
                                                        <strong>Configuration {ci + 1}</strong>
                                                        <button type="button" className="add-remove-button" onClick={() => removeEquipmentConfigDraft(i, ci)}>Remove Configuration</button>
                                                    </div>
                                                    <div className="form-field">
                                                        <label>Config Name <span className="required-asterisk">*</span></label>
                                                        <input type="text" placeholder="e.g. Filter Replacement" value={draft.name}
                                                            onChange={e => updateEquipmentConfigDraft(i, ci, 'name', e.target.value)} />
                                                    </div>
                                                    <div className="form-field">
                                                        <label>Start Date (optional — set together with an interval for a recurring schedule)</label>
                                                        <input type="date" value={draft.startDate}
                                                            onChange={e => updateEquipmentConfigDraft(i, ci, 'startDate', e.target.value)} />
                                                    </div>
                                                    <div className="form-field">
                                                        <label>Recurs Every</label>
                                                        <div className="schedule-row">
                                                            <input type="number" min={1} placeholder="e.g. 30" value={draft.intervalValue}
                                                                onChange={e => updateEquipmentConfigDraft(i, ci, 'intervalValue', e.target.value)} />
                                                            <select value={draft.intervalUnit}
                                                                onChange={e => updateEquipmentConfigDraft(i, ci, 'intervalUnit', e.target.value)}>
                                                                <option value="HOURS">Hours</option>
                                                                <option value="DAYS">Days</option>
                                                                <option value="WEEKS">Weeks</option>
                                                                <option value="MONTHS">Months</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                    {draft.dataFields.map((df, fi) => (
                                                        <div key={fi} className="data-field-row">
                                                            <input type="text" placeholder="key" value={df.key}
                                                                onChange={e => updateEquipmentConfigDraftDataField(i, ci, fi, 'key', e.target.value)} />
                                                            <input type="text" placeholder="value" value={df.value}
                                                                onChange={e => updateEquipmentConfigDraftDataField(i, ci, fi, 'value', e.target.value)} />
                                                            <button type="button" className="add-remove-button" onClick={() => removeEquipmentConfigDraftDataField(i, ci, fi)}>Remove</button>
                                                        </div>
                                                    ))}
                                                    <button type="button" className="add-secondary-button" onClick={() => addEquipmentConfigDraftDataField(i, ci)}>
                                                        + Add Data Field
                                                    </button>
                                                </div>
                                            ))}
                                            <button type="button" className="add-secondary-button" onClick={() => addEquipmentConfigDraft(i)}>
                                                + Add Configuration
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                <button type="button" className="add-secondary-button" onClick={addEquipmentDraft}>
                                    + Add Equipment
                                </button>
                            </div>

                            <button type="button" className="add-submit-button" onClick={handleAddLabSubmit}>Add Lab</button>
                        </form>
                    )}

                    {selectedValue === 'equipment' && (
                        <form className="add-form-card" onSubmit={(e) => e.preventDefault()}>
                            <div className="add-form-section">
                                <div className="form-field">
                                    <label htmlFor="lab">Select a Lab</label>
                                    <select name="lab" id="lab" value={selectedLabId} onChange={handleSelectLabChange}>
                                        <option value="" disabled>Choose a lab</option>
                                        {labs.map((lab) => (
                                            <option key={lab.id} value={lab.id}> {lab.name} </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* only allows user to add equipment if lab is selected */}
                            {selectedLabId !== "" && (
                                <>
                                    <div className="add-form-section">
                                        <div className="form-field">
                                            <label htmlFor="ename">Equipment Name <span className="required-asterisk">*</span></label>
                                            <input type="text" id="ename" placeholder="e.g. 3D Printer #2" />
                                        </div>
                                    </div>

                                    <div className="add-form-section">
                                        <span className="add-form-section-title">Data Field(s)</span>
                                        {Array.from({ length: dataFieldCount }).map((_, i) => (
                                            <div key={i} className="data-field-row">
                                                <input type="text" id={`key${i}`} placeholder="key" defaultValue={reccomendedKeys[i]} />
                                                <input type="text" id={`dataField${i}`} placeholder="value" />
                                            </div>
                                        ))}
                                        <div className="add-form-section-actions">
                                            <button type="button" className="add-secondary-button" onClick={addDataField}>
                                                + Add Data Field
                                            </button>
                                            <button type="button" className="add-secondary-button" onClick={removeDataField}>
                                                − Remove Data Field
                                            </button>
                                        </div>
                                    </div>

                                    <div className="add-form-section">
                                        <span className="add-form-section-title">Maintenance Configurations</span>
                                        <p className="add-form-section-hint">Optional — configurations can also be added later from the equipment page.</p>
                                        {configDrafts.map((draft, i) => (
                                            <div key={i} className="draft-card">
                                                <div className="draft-card-header">
                                                    <strong>Configuration {i + 1}</strong>
                                                    <button type="button" className="add-remove-button" onClick={() => removeConfigDraft(i)}>Remove Configuration</button>
                                                </div>
                                                <div className="form-field">
                                                    <label>Config Name <span className="required-asterisk">*</span></label>
                                                    <input type="text" placeholder="e.g. Filter Replacement" value={draft.name}
                                                        onChange={e => updateConfigDraft(i, 'name', e.target.value)} />
                                                </div>
                                                <div className="form-field">
                                                    <label>Start Date (optional — set together with an interval for a recurring schedule)</label>
                                                    <input type="date" value={draft.startDate}
                                                        onChange={e => updateConfigDraft(i, 'startDate', e.target.value)} />
                                                </div>
                                                <div className="form-field">
                                                    <label>Recurs Every</label>
                                                    <div className="schedule-row">
                                                        <input type="number" min={1} placeholder="e.g. 30" value={draft.intervalValue}
                                                            onChange={e => updateConfigDraft(i, 'intervalValue', e.target.value)} />
                                                        <select value={draft.intervalUnit}
                                                            onChange={e => updateConfigDraft(i, 'intervalUnit', e.target.value)}>
                                                            <option value="HOURS">Hours</option>
                                                            <option value="DAYS">Days</option>
                                                            <option value="WEEKS">Weeks</option>
                                                            <option value="MONTHS">Months</option>
                                                        </select>
                                                    </div>
                                                </div>
                                                {draft.dataFields.map((df, fi) => (
                                                    <div key={fi} className="data-field-row">
                                                        <input type="text" placeholder="key" value={df.key}
                                                            onChange={e => updateConfigDraftDataField(i, fi, 'key', e.target.value)} />
                                                        <input type="text" placeholder="value" value={df.value}
                                                            onChange={e => updateConfigDraftDataField(i, fi, 'value', e.target.value)} />
                                                        <button type="button" className="add-remove-button" onClick={() => removeConfigDraftDataField(i, fi)}>Remove</button>
                                                    </div>
                                                ))}
                                                <button type="button" className="add-secondary-button" onClick={() => addConfigDraftDataField(i)}>
                                                    + Add Data Field
                                                </button>
                                            </div>
                                        ))}
                                        <button type="button" className="add-secondary-button" onClick={addConfigDraft}>
                                            + Add Configuration
                                        </button>
                                    </div>

                                    <button type="button" className="add-submit-button" onClick={handleAddEquipmentSubmit}>Add Equipment</button>
                                </>
                            )}
                        </form>
                    )}

                    {selectedValue === 'records' && (
                        <>
                            <div className="add-form-card">
                                <div className="add-form-section">
                                    <span className="add-form-section-title">Which form?</span>
                                    <p className="add-form-section-hint">
                                        Define custom fields for a specific piece of equipment. These are added on top of
                                        the standard fields already built into each form — if you don't add anything here,
                                        the form just asks the standard questions.
                                    </p>
                                    <div className="item-type-toggle view-toggle">
                                        <button type="button" className={recordType === 'task' ? 'active' : ''} onClick={() => setRecordType('task')}>
                                            Maintenance Task
                                        </button>
                                        <button type="button" className={recordType === 'log' ? 'active' : ''} onClick={() => setRecordType('log')}>
                                            Maintenance Log
                                        </button>
                                        <button type="button" className={recordType === 'incident' ? 'active' : ''} onClick={() => setRecordType('incident')}>
                                            Incident Report
                                        </button>
                                    </div>
                                </div>

                                <div className="add-form-section">
                                    <div className="form-field">
                                        <label htmlFor="recordLab">Lab</label>
                                        <select id="recordLab" value={recordLabId} onChange={e => handleRecordLabChange(e.target.value)}>
                                            <option value="" disabled>Choose a lab</option>
                                            {labs.map(lab => (
                                                <option key={lab.id} value={lab.id}>{lab.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="form-field">
                                        <label htmlFor="recordEquipment">Equipment</label>
                                        <select id="recordEquipment" value={recordEquipmentId} onChange={e => setRecordEquipmentId(e.target.value)} disabled={!recordLabId}>
                                            <option value="" disabled>{recordLabId ? 'Choose equipment' : 'Choose a lab first'}</option>
                                            {recordEquipmentOptions.map(eq => (
                                                <option key={eq.id} value={eq.id}>{eq.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {recordEquipmentId && (
                                <TemplateEditor
                                    key={`${recordEquipmentId}-${recordType}`}
                                    equipmentId={recordEquipmentId}
                                    formType={RECORD_TYPE_TO_FORM_TYPE[recordType]}
                                />
                            )}
                        </>
                    )}

                    <Toaster position='bottom-center' />
                </div>
            </div>
        </div>
    );
}

export default Add;
