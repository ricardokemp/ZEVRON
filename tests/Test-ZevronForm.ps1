param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[^@\s]+@[^@\s]+\.[^@\s]+$')]
    [string]$Email,

    [switch]$ConfirmSend
)

$ErrorActionPreference = 'Stop'
$webAppUrl = 'https://script.google.com/macros/s/AKfycbwn5jvnA2H6MeSwyWxE29dNgxewA-Bao6uhqXbJ5g2EIoCwTqTVfVTUxY0Wjyr-nV-q/exec'

if (-not $ConfirmSend) {
    throw "Este teste envia dois e-mails reais: um aviso administrativo e uma confirmação para o endereço informado. Revise o endereço e execute novamente com -ConfirmSend para autorizar."
}

$requestId = 'ps-' + [guid]::NewGuid().ToString('N').Substring(0, 12)

$formData = @{
    requestId    = $requestId
    website      = ''
    Nome         = 'Teste de integração PowerShell'
    Empresa      = 'Empresa de Teste ZEVRON'
    email        = $Email
    Telefone     = '(11) 90000-0000'
    'Serviço'    = 'Inspeção visual com drone'
    CEP          = '07000-000'
    'Número'     = '100'
    Rua          = 'Rua de Teste'
    Bairro       = 'Centro'
    Complemento = 'Teste automatizado'
    Cidade       = 'Guarulhos'
    UF           = 'SP'
    Prazo        = 'A combinar'
    'Descrição'  = 'Mensagem de teste enviada pelo PowerShell para validar o formulário ZEVRON, a confirmação automática e a resposta personalizada.'
}

Write-Host 'Enviando solicitação de teste para o Web App da ZEVRON...' -ForegroundColor Cyan
Write-Host "Destinatário da confirmação: $Email"
Write-Host "Identificador do teste: $requestId"

$response = Invoke-WebRequest -Uri $webAppUrl -Method Post -Body $formData -ContentType 'application/x-www-form-urlencoded' -UseBasicParsing -TimeoutSec 60
$responseText = [string]$response.Content

$jsonMatch = [regex]::Match(
    $responseText,
    'postMessage\((\{.*?\}),\s*["'']\*["'']\)',
    [System.Text.RegularExpressions.RegexOptions]::Singleline
)

if (-not $jsonMatch.Success) {
    Write-Host 'A resposta não trouxe o retorno esperado do formulário.' -ForegroundColor Yellow
    Write-Host "HTTP: $([int]$response.StatusCode)"
    Write-Host $responseText
    throw 'Não foi possível validar o retorno do Apps Script.'
}

$result = $jsonMatch.Groups[1].Value | ConvertFrom-Json

if ($result.requestId -ne $requestId) {
    throw "O identificador retornado não corresponde ao teste enviado. Esperado: $requestId. Recebido: $($result.requestId)"
}

if ($result.status -ne 'success') {
    Write-Host 'O Apps Script retornou erro ao processar a solicitação.' -ForegroundColor Red
    Write-Host $responseText
    throw 'Teste de integração reprovado.'
}

Write-Host ''
Write-Host 'O Apps Script confirmou o processamento da solicitação.' -ForegroundColor Green
Write-Host 'Verifique a caixa de entrada administrativa e a caixa do endereço de teste.' -ForegroundColor Green
Write-Host 'No e-mail administrativo, confira o botão RESPONDER AO CLIENTE.' -ForegroundColor Green
Write-Host 'O teste não clica no botão nem envia a resposta personalizada.' -ForegroundColor Yellow
