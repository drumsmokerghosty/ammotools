import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    ResponsiveContainer,
} from "recharts";

const filterByTimeRange = (data, range) => {
    if (range === "all") return data;

    const now = Date.now();
    const ranges = {
        "24h": 24 * 60 * 60 * 1000,
        "7d": 7 * 24 * 60 * 60 * 1000,
        "30d": 30 * 24 * 60 * 60 * 1000,
    };

    return data.filter((entry) => now - entry.date <= ranges[range]);
};

const AmmoGraph = ({ data, timeRange }) => {
    const filteredData = filterByTimeRange(data, timeRange);

    const formattedData = filteredData.map((entry) => ({
        ...entry,
        formattedDate: new Date(entry.date).toLocaleDateString(),
    }));

    return (
        <div style={{ width: "100%", height: 300 }}>
            <ResponsiveContainer width="95%" height="100%">
                <LineChart data={formattedData}>
                    <CartesianGrid stroke="#444" />
                    <XAxis dataKey="formattedDate" stroke="#ddd" />
                    <YAxis stroke="#ddd" />
                    <Tooltip />
                    <Line type="monotone" dataKey="price" stroke="#d73939" strokeWidth={2} />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
};

export default AmmoGraph;