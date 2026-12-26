from independent import transcribe, read, Path

for row in read('private/transfer/results.json'):
    result = transcribe(Path('private/transfer') / (row['id'] + '.wav'))
    if result['sha256'] != row['sha256']:
        raise ValueError('Recording mismatch')
