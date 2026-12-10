"""Envío del código de acceso (OTP). Backends: none | smtp | gmail."""
import base64
import logging
import smtplib
from email.mime.text import MIMEText

from ..core.config import settings

log = logging.getLogger(__name__)

SUBJECT = "PrácticaPE: tu código de acceso es {code}"


def render_body(code: str, minutes: int) -> str:
    return (
        "Tu código de acceso a PrácticaPE es: {code}\n\n"
        "Vence en {minutes} minutos. Si no lo pediste, ignora este correo.\n"
    ).format(code=code, minutes=minutes)


def _send_smtp(to: str, code: str) -> bool:
    if not settings.smtp_enabled:
        return False
    msg = MIMEText(render_body(code, settings.otp_expire_minutes), "plain", "utf-8")
    msg["Subject"] = SUBJECT.format(code=code)
    msg["From"] = settings.smtp_from
    msg["To"] = to
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as s:
            if settings.smtp_tls:
                s.starttls()
            s.login(settings.smtp_user, settings.smtp_password)
            s.sendmail(settings.smtp_from, [to], msg.as_string())
        return True
    except Exception as e:  # noqa: BLE001
        log.warning("smtp fallo: %s", e)
        return False


def _gmail_send_message(to: str, subject: str, body: str) -> bool:
    """API de Gmail con el token OAuth ya autorizado (sin SMTP y sin coste)."""
    path = settings.gmail_token_path
    if not path or not __import__("os").path.isfile(path):
        return False
    try:
        from google.oauth2.credentials import Credentials
        from googleapiclient.discovery import build
    except Exception:  # pragma: no cover - dependencia opcional
        return False

    scopes = [
        "https://www.googleapis.com/auth/gmail.send",
        "https://www.googleapis.com/auth/gmail.readonly",
    ]
    try:
        creds = Credentials.from_authorized_user_file(path, scopes)
        service = build("gmail", "v1", credentials=creds, cache_discovery=False)
        # el MIME necesita las cabeceras To/From/Subject o Gmail responde
        # "Recipient address required"
        msg = MIMEText(body, "plain", "utf-8")
        msg["Subject"] = subject
        msg["From"] = settings.gmail_from or "me"
        msg["To"] = to
        raw = base64.urlsafe_b64encode(msg.as_string().encode("utf-8")).decode("ascii")
        service.users().messages().send(userId="me", body={"raw": raw}).execute()
        return True
    except Exception as e:  # noqa: BLE001
        log.warning("gmail fallo: %s", e)
        return False


def _send_gmail(to: str, code: str) -> bool:
    return _gmail_send_message(
        to, SUBJECT.format(code=code), render_body(code, settings.otp_expire_minutes)
    )


def send_code(to: str, code: str) -> str:
    """Devuelve el canal usado: 'gmail' | 'smtp' | 'none'."""
    if settings.mail_backend == "gmail":
        return "gmail" if _send_gmail(to, code) else "none"
    if settings.mail_backend == "smtp":
        return "smtp" if _send_smtp(to, code) else "none"
    return "none"


LEAD_SUBJECT = "PrácticaPE: nuevo mensaje de {name}"


def notificar_lead(lead) -> str:
    """Aviso de un mensaje del formulario de contacto. Devuelve 'gmail' | 'smtp' | 'none'.

    Nunca lanza: el guardado del mensaje ya ocurrió y el usuario recibió su
    confirmación; un fallo de correo no debe romper la respuesta.
    """
    to = settings.lead_notify_email
    if not to or settings.mail_backend == "none":
        return "none"
    cuerpo = (
        "Nuevo mensaje recibido en PrácticaPE\n"
        "------------------------------------\n"
        "Nombre: {name}\n"
        "Correo: {email}\n"
        "Teléfono: {phone}\n"
        "Tipo: {type}\n\n"
        "Mensaje:\n{message}\n"
    ).format(
        name=lead.name,
        email=lead.email or "(no lo dio)",
        phone=lead.phone or "(no lo dio)",
        type=lead.type or "contact",
        message=lead.message,
    )
    asunto = LEAD_SUBJECT.format(name=lead.name[:60])
    try:
        if settings.mail_backend == "gmail":
            return "gmail" if _gmail_send_message(to, asunto, cuerpo) else "none"
        if settings.mail_backend == "smtp":
            return "smtp" if _send_smtp_text(to, asunto, cuerpo) else "none"
    except Exception as e:  # noqa: BLE001
        log.warning("aviso de lead fallo: %s", e)
    return "none"


def _send_smtp_text(to: str, subject: str, body: str) -> bool:
    if not settings.smtp_enabled:
        return False
    msg = MIMEText(body, "plain", "utf-8")
    msg["Subject"] = subject
    msg["From"] = settings.smtp_from
    msg["To"] = to
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as s:
            if settings.smtp_tls:
                s.starttls()
            s.login(settings.smtp_user, settings.smtp_password)
            s.sendmail(settings.smtp_from, [to], msg.as_string())
        return True
    except Exception as e:  # noqa: BLE001
        log.warning("smtp fallo: %s", e)
        return False
