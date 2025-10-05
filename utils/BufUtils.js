import * as XLSX from 'xlsx';

class BufUtils {

    static readJudgeSheet(judgeFile) {
        return new Promise((resolve, reject) => {
            const judgeReader = new FileReader();
            judgeReader.onload = (e) => {
                const file1Buffer = e.target.result;
                const workbook = XLSX.read(file1Buffer, { type: 'array' });
                const worksheet = workbook.Sheets['Copy Sheet'];
                const jsonData = XLSX.utils.sheet_to_json(worksheet);
                resolve(jsonData);
            };
            judgeReader.onerror = reject;
            judgeReader.readAsArrayBuffer(judgeFile);
        });
    }

    static readStaffSheet(staffFile) {
        return new Promise((resolve, reject) => {
            const staffReader = new FileReader();
            staffReader.onload = () => {
                const file1Buffer = staffReader.result;
                const workbook = XLSX.read(file1Buffer, { type: 'buffer' });
                const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                const jsonData = XLSX.utils.sheet_to_json(worksheet);
                resolve(jsonData);
            };
            staffReader.onerror = reject;
            staffReader.readAsArrayBuffer(staffFile);
        });
    }

    static getJudges(judgeFile) {
        const filterBetweenSummaryAndExample = (arr) => arr.slice(arr.indexOf('Summary') + 1, arr.indexOf('Example')).filter(e => e);
        return new Promise((resolve, reject) => {
            const judgeReader = new FileReader();
            judgeReader.onload = (e) => {
                const file1Buffer = e.target.result;
                const workbook = XLSX.read(file1Buffer, { type: 'array' });
                const judges = filterBetweenSummaryAndExample(workbook.SheetNames)
                resolve(judges);
            };
            judgeReader.onerror = reject;
            judgeReader.readAsArrayBuffer(judgeFile);
        });
    }

    static returnBuffer(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const fileBuffer = reader.result;
                resolve(fileBuffer);
            };
            reader.onerror = reject;
            reader.readAsArrayBuffer(file);
        });
    }

}

export default BufUtils;