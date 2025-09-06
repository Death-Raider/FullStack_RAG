import sys
from PyPDF2 import PdfReader
from io import BytesIO
import sys
sys.stdout.reconfigure(encoding='utf-8')

def extract_text_from_bytes(pdf_bytes: bytes) -> str:
    reader = PdfReader(BytesIO(pdf_bytes))
    text = ""
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text += page_text + "\n"
    return text

if __name__ == "__main__":
    pdf_bytes = sys.stdin.buffer.read()
    text = extract_text_from_bytes(pdf_bytes)
    print(text)
