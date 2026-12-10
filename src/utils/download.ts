/** Save text/JSON as a file download. */
export const download = (data: BlobPart, type: string, name: string) => {
	const a = document.createElement("a");
	a.href = URL.createObjectURL(new Blob([data], { type }));
	a.download = name;
	a.click();
};
