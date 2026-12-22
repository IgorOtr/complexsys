<?php
/**
 * POST /api/contato: recebe o formulário de diagnóstico (JSON) e envia por SMTP.
 * Configuração por variáveis de ambiente (ver docs/DEPLOY-COOLIFY.md).
 */
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

require __DIR__ . '/vendor/autoload.php';

date_default_timezone_set('America/Sao_Paulo');

function responder(int $status, array $corpo): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($corpo, JSON_UNESCAPED_UNICODE);
    exit;
}

function env(string $nome, string $padrao = ''): string
{
    $valor = getenv($nome);
    return $valor === false || trim($valor) === '' ? $padrao : trim($valor);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    responder(405, ['ok' => false, 'erro' => 'metodo_nao_permitido']);
}

// Exigir JSON e a mesma origem impede que outros sites enviem o formulário
if (!str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json')) {
    responder(415, ['ok' => false, 'erro' => 'formato_invalido']);
}
$origem = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origem !== '') {
    $host = parse_url($origem, PHP_URL_HOST);
    $hostSite = parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST);
    if (!$host || $host !== $hostSite) {
        responder(403, ['ok' => false, 'erro' => 'origem_invalida']);
    }
}

$entrada = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($entrada)) {
    responder(400, ['ok' => false, 'erro' => 'json_invalido']);
}

// Campo invisível para pessoas: se veio preenchido, é robô. Responde ok sem enviar.
if (!empty($entrada['cxs_extra'])) {
    error_log('[contato] descartado pelo honeypot');
    responder(200, ['ok' => true]);
}

$dados = [];
foreach (['nome', 'empresa', 'email', 'whatsapp', 'desafio'] as $campo) {
    $valor = is_string($entrada[$campo] ?? null) ? $entrada[$campo] : '';
    $valor = mb_scrub($valor, 'UTF-8');
    // Só o desafio aceita quebra de linha; nos demais, caracteres de controle viram espaço
    $valor = $campo === 'desafio'
        ? preg_replace('/[^\P{C}\n\t]/u', '', str_replace(["\r\n", "\r"], "\n", $valor))
        : preg_replace('/\p{C}+/u', ' ', $valor);
    $dados[$campo] = trim((string) $valor);
}

$entre = static fn (string $v, int $min, int $max): bool => mb_strlen($v) >= $min && mb_strlen($v) <= $max;
$digitos = strlen((string) preg_replace('/\D/', '', $dados['whatsapp']));
$erros = array_filter([
    'nome' => $entre($dados['nome'], 3, 120) ? '' : 'Digite seu nome completo.',
    'empresa' => $entre($dados['empresa'], 2, 120) ? '' : 'Informe o nome da empresa.',
    'email' => $entre($dados['email'], 5, 254) && PHPMailer::validateAddress($dados['email'], 'php')
        ? '' : 'Digite um e-mail válido. Ex.: voce@empresa.com.br',
    'whatsapp' => $digitos >= 10 && $digitos <= 11 && mb_strlen($dados['whatsapp']) <= 20
        ? '' : 'Digite o número com DDD. Ex.: (11) 91234-5678',
    'desafio' => $entre($dados['desafio'], 20, 5000) ? '' : 'Descreva o desafio em 20 a 5.000 caracteres.',
]);
if ($erros) {
    responder(422, ['ok' => false, 'erro' => 'campos_invalidos', 'campos' => $erros]);
}

$smtpHost = env('SMTP_HOST');
$smtpUser = env('SMTP_USER');
$remetente = env('MAIL_FROM', $smtpUser);
$destinos = array_filter(array_map('trim', explode(',', env('MAIL_TO'))));
if ($smtpHost === '' || $remetente === '' || !$destinos) {
    error_log('[contato] SMTP não configurado: defina SMTP_HOST, MAIL_TO e MAIL_FROM (ou SMTP_USER)');
    responder(503, ['ok' => false, 'erro' => 'envio_indisponivel']);
}

$rotulos = [
    'nome' => 'Nome',
    'empresa' => 'Empresa',
    'email' => 'E-mail',
    'whatsapp' => 'WhatsApp',
    'desafio' => 'Desafio',
];
$html = '';
$texto = '';
foreach ($rotulos as $campo => $rotulo) {
    $seguro = nl2br(htmlspecialchars($dados[$campo], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));
    $html .= '<p style="margin:0 0 18px"><strong style="display:block;color:#5B2BD9;font-size:12px">'
        . $rotulo . '</strong>' . $seguro . '</p>';
    $texto .= $rotulo . ': ' . $dados[$campo] . "\n\n";
}
$recebido = 'Recebido pelo site em ' . date('d/m/Y \à\s H:i');

try {
    $mail = new PHPMailer(true);
    $mail->isSMTP();
    $mail->CharSet = PHPMailer::CHARSET_UTF8;
    $mail->Timeout = 10;
    $mail->Host = $smtpHost;
    $mail->Port = (int) env('SMTP_PORT', '587');
    $mail->SMTPAuth = $smtpUser !== '';
    $mail->Username = $smtpUser;
    $mail->Password = env('SMTP_PASS');

    // tls = STARTTLS (587), ssl = TLS direto (465), none = sem criptografia (só testes)
    switch (strtolower(env('SMTP_SECURE', $mail->Port === 465 ? 'ssl' : 'tls'))) {
        case 'ssl':
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
            break;
        case 'none':
            $mail->SMTPSecure = '';
            $mail->SMTPAutoTLS = false;
            break;
        default:
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
    }

    $mail->setFrom($remetente, env('MAIL_FROM_NAME', 'Site ComplexSys'));
    foreach ($destinos as $destino) {
        $mail->addAddress($destino);
    }
    // Responder o e-mail vai direto para quem preencheu o formulário
    $mail->addReplyTo($dados['email'], $dados['nome']);
    $mail->Subject = 'Novo diagnóstico: ' . $dados['nome'] . ' (' . $dados['empresa'] . ')';
    $mail->isHTML(true);
    $mail->Body = '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#0B0B0F;max-width:600px">'
        . '<h1 style="font-size:20px;margin:0 0 24px">Nova solicitação de diagnóstico</h1>' . $html
        . '<p style="font-size:12px;color:#4B5060">' . $recebido . '</p></div>';
    $mail->AltBody = "Nova solicitação de diagnóstico\n\n" . $texto . $recebido;
    $mail->send();
} catch (Throwable $e) {
    // Sem dados pessoais no log
    error_log('[contato] falha no envio: ' . $e->getMessage());
    responder(502, ['ok' => false, 'erro' => 'falha_no_envio']);
}

responder(200, ['ok' => true]);
