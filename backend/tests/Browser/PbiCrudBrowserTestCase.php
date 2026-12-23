<?php

namespace Tests\Browser;

use Laravel\Dusk\Browser;
use Tests\DuskTestCase;

abstract class PbiCrudBrowserTestCase extends DuskTestCase
{
    protected function clearBrowserState(Browser $browser): void
    {
        $browser->visit('http://localhost:3000/login')
            ->script("localStorage.clear(); sessionStorage.clear();");
    }

    protected function loginAsAdmin(Browser $browser): void
    {
        $this->clearBrowserState($browser);
        $browser->visit('http://localhost:3000/login')
            ->refresh()
            ->waitFor('input[type="email"]', 10)
            ->type('input[type="email"]', 'bk@sekolah.ac.id')
            ->type('input[type="password"]', 'password')
            ->press('Masuk ke Dashboard')
            ->waitForLocation('/dashboard', 15);
    }

    protected function clickRowAction(Browser $browser, string $uniqueText, string $buttonText): void
    {
        $encodedArguments = json_encode([$uniqueText, $buttonText], JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT);
        $browser->script(<<<JS
            const [needle, label] = {$encodedArguments};
            const row = [...document.querySelectorAll('tr')].find((element) => element.innerText.includes(needle));
            if (!row) throw new Error('Row not found: ' + needle);
            const button = [...row.querySelectorAll('button')].find((element) => element.innerText.trim().includes(label));
            if (!button) throw new Error('Button not found: ' + label);
            button.click();
        JS);
    }

    protected function setControlledField(Browser $browser, string $selector, string $value, string $elementType = 'HTMLInputElement'): void
    {
        $encodedValue = json_encode($value, JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT);
        $browser->script("const el=document.querySelector('{$selector}'); if(!el) throw new Error('Field not found: {$selector}'); const set=Object.getOwnPropertyDescriptor({$elementType}.prototype,'value').set; set.call(el,{$encodedValue}); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));");
    }

    protected function clickById(Browser $browser, string $id): void
    {
        $browser->script("const el=document.getElementById('{$id}'); if(!el) throw new Error('Button not found: {$id}'); el.click();");
    }

    protected function setContentEditable(Browser $browser, string $selector, string $text): void
    {
        $encodedText = json_encode($text, JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT);
        $browser->script("const el=document.querySelector('{$selector}'); if(!el) throw new Error('Editor not found: {$selector}'); el.innerHTML='<p>'+{$encodedText}+'</p>'; el.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:{$encodedText}}));");
    }
}
