<?php

namespace Tests\Feature;

use Tests\TestCase;

class ApiErrorMessagesTest extends TestCase
{
    public function test_login_validation_returns_french_field_errors(): void
    {
        $this->postJson('/api/login', [])
            ->assertUnprocessable()
            ->assertJsonPath(
                'message',
                'Les informations saisies sont invalides. Vérifiez les champs signalés.'
            )
            ->assertJsonPath('errors.email.0', 'Le champ adresse e-mail est obligatoire.')
            ->assertJsonPath('errors.password.0', 'Le champ mot de passe est obligatoire.');
    }

}
