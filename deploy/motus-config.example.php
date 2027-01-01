<?php
/**
 * MOTUS backend configuration — TEMPLATE.
 *
 * 1. Copy this file and name the copy:  motus-config.php
 * 2. Fill in the values below (database from hPanel → Databases).
 * 3. Upload it with File Manager to the folder ABOVE public_html
 *    (the same folder as synthea-contact-config.php, e.g.
 *    /home/<user>/domains/syntheatech.com/motus-config.php).
 *    Never put it inside public_html and never commit it to GitHub.
 */
return [
    // MySQL database (hPanel → Databases → Management)
    'db_host' => 'localhost',
    'db_port' => 3306,
    'db_name' => 'u000000000_motus',      // e.g. u123456789_motus
    'db_user' => 'u000000000_motus',
    'db_pass' => 'PUT-THE-DATABASE-PASSWORD-HERE',

    // Who receives new-request notifications
    'admin_email' => 'sadhan-jyoti.dutta@syntheatech.com',

    // Sender of all MOTUS emails (must be a mailbox on syntheatech.com)
    'from_email' => 'sadhan-jyoti.dutta@syntheatech.com',
    'from_name' => 'MOTUS by Synthea',

    // "mail" works without a password on Hostinger; "smtp" is more reliable.
    'transport' => 'mail',
    'smtp_host' => 'smtp.hostinger.com',
    'smtp_port' => 465,
    'smtp_secure' => 'ssl',
    'smtp_user' => 'sadhan-jyoti.dutta@syntheatech.com',
    'smtp_pass' => 'PUT-THE-MAILBOX-PASSWORD-HERE',

    'site_url' => 'https://motus.syntheatech.com',

    // One-time token to create the admin account at /admin/ (min. 16 random
    // characters). You can delete it after the account has been created.
    'setup_token' => 'PUT-A-LONG-RANDOM-SETUP-TOKEN-HERE',

    // Data retention used by Admin → Data & privacy (must match the privacy policy)
    'retention_months_requests' => 36,
    'retention_months_waitlist' => 24,
];
